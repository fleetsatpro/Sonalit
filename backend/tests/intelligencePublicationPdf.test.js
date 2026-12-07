const fs=require('fs');
const path=require('path');

describe('ultra publication PDF invariants',()=>{
  const source=()=>fs.readFileSync(path.join(__dirname,'../src/services/intelligencePublicationPdf.js'),'utf8');
  test('uses high-resolution geospatial artwork and research dossier layout',()=>{
    const s=source();
    expect(s).toContain('const W=2400,H=1440,pad=140');
    expect(s).toContain("title('CONTENTS'");
    expect(s).toContain("title('RESEARCH & CORROBORATION'");
    expect(s).toContain("title('INCIDENT RESEARCH DOSSIER'");
    expect(s).toContain("title('VISUAL INTELLIGENCE'");
    expect(s).toContain('function researchChain');
    expect(s).toContain('function timeline');
  });
  test('supports attachment disposition for explicit downloads',()=>{
    const s=source();
    expect(s).toContain('ResponseContentDisposition');
    expect(s).toContain('attachment; filename=');
  });
  test('stores provenance-linked research images when available',()=>{
    const s=source();
    expect(s).toContain('fetchImages(rows,researchSources=[])');
    expect(s).toContain('researchSources');
  });

  test('PDF source totals use the fused independent-publisher count',()=>{
    const s=source();
    expect(s).toContain('source_count:new Set((Array.isArray(event.observations)?event.observations:[]).filter(o=>o&&o.source_id).map(independentSourceKey)).size');
    expect(s).toContain('COUNT(DISTINCT o.source_id)::int AS feed_source_count');
  });
  test('successful regeneration stamps the renderer version checked by PDF delivery',()=>{
    const s=source();
    const ready=s.slice(s.indexOf("UPDATE intel_publications SET pdf_status='ready'"),s.indexOf("UPDATE intel_publications SET pdf_status='ready'")+850);
    expect(ready).toContain("body=jsonb_set(COALESCE(body,'{}'::jsonb),'{generator}'");
    expect(ready).toContain("jsonb_build_object('pdf_renderer_version',$4::text)");
    expect(ready).toContain('key,PDF_RENDERER_VERSION');
    expect(s).toContain("row.body?.generator?.pdf_renderer_version||'')!==PDF_RENDERER_VERSION");
  });
  test('missing stored PDF objects become retryable instead of remaining falsely ready',()=>{
    const s=source();
    const start=s.indexOf('async function getPublicationPdfObjectUnsafe');
    const end=s.indexOf('async function getPublicationPdfObject(orgId,publicationId)',start);
    const access=s.slice(start,end);
    expect(access).toContain('publication_pdf_object_not_found');
    expect(access).toContain("SET pdf_status='failed',pdf_error=$3,updated_at=NOW()");
    expect(access).toContain("AND status='published' AND pdf_status='ready' AND pdf_key=$4");
    expect(s).toContain("pdf_error LIKE 'Publication PDF object not found%'");
  });
  test('Cloudflare publication PDFs use the private intelligence R2 capability proxy rather than placeholder S3 credentials',()=>{
    const s=source();
    expect(s).toContain("bucket:'intelligence',key,mimeType:'application/pdf',ttlSeconds:300");
    expect(s).toContain("bucket:'intelligence',key,ttlSeconds:300,fileName:filename,download");
    expect(s).toContain("bucket:'intelligence',key,ttlSeconds:120,fileName:'sonalit-intelligence-publication.pdf',download:false");
    expect(s).toContain("'x-sonalit-internal-key':proxy.secret");
    expect(s).toContain("process.env.R2_INTELLIGENCE_BUCKET");
    const proxy = fs.readFileSync(path.join(__dirname, '../src/utils/r2ProxyBootstrap.cjs'), 'utf8');
    expect(proxy).toContain("bucket === 'sonalit-intelligence-publications' || bucket === process.env.R2_INTELLIGENCE_BUCKET");
    expect(proxy).toContain("return 'intelligence'");
    const worker=fs.readFileSync(path.join(__dirname,'../../cloudflare/worker.mjs'),'utf8');
    expect(worker).toContain('env.INTELLIGENCE_PUBLICATIONS');
    expect(worker).toContain('"intelligence"');
    const wrangler=fs.readFileSync(path.join(__dirname,'../../wrangler.toml'),'utf8');
    expect(wrangler).toContain('bucket_name = "sonalit-intelligence-publications"');
  });


  test('Cloudflare PDF consumers load the browserified PDFKit bundle with inlined standard fonts',()=>{
    const wrapper=fs.readFileSync(path.join(__dirname,'../src/utils/pdfkit.js'),'utf8');
    expect(wrapper).toContain("require('pdfkit/js/pdfkit.standalone.js')");
    expect(wrapper).toContain("require('pdfkit')");
    expect(wrapper).toContain("process.env.CLOUDFLARE_WORKERS === 'true'");
    const sources=[
      '../src/routes/reports.js',
      '../src/routes/claims.js',
      '../src/routes/secureJourneyManagement.js',
      '../src/utils/custodyPdfGenerator.js',
      '../src/utils/convoyPdfGenerator.js',
      '../src/services/intelligencePublicationPdf.js',
      '../src/services/intelligencePublicationPdfProfessional.js',
    ];
    for(const relative of sources){
      const source=fs.readFileSync(path.join(__dirname,relative),'utf8');
      expect(source).toContain('pdfkit');
      expect(source).not.toContain("require('pdfkit')");
    }
  });

});
