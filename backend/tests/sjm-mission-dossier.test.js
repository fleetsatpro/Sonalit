'use strict';

const { validateDossier, validateInspection, VEHICLE_CHECKS } = require('../src/routes/sjmMissionDossier');

function validDossier(overrides={}) {
  const now=new Date();
  const future=new Date(now.getTime()+7*24*60*60*1000);
  return {
    task_order:{
      task_number:'SJM-TEST-001',agreement_reference:'AGR-TEST-001',agreement_date:'2026-11-01',
      task_name:'Executive travel support',service:'Secure Travel Management',
      proposed_start_date:'2026-12-13',probable_end_date:'2026-12-15',estimated_duration_days:3,
      scope:'A bounded, client-authorised travel support assignment.',
      deliverables:[
        {name:'Itinerary update',recipient:'ROC',due_local_time:'18:00'},
        {name:'Daily Task Report',recipient:'ROC',due_local_time:'20:00'},
      ],
    },
    mission_profile:{client_point_of_contact:'Client duty officer',client_point_of_contact_email:'operations@example.test'},
    threat_assessment:{
      level:'MODERATE',assessed_at:now.toISOString(),review_due_at:future.toISOString(),
      summary:'Assessment recorded against dated source material.',
      concerns:['Local disruption may affect planned movements.'],
      recommendations:['Review the assessment before each operational period.'],
      sources:[{label:'Country risk update',url:'https://example.test/risk',observed_at:now.toISOString()}],
    },
    key_locations:[{kind:'hospital',name:'Verified medical facility',address:'Address independently confirmed',phone:'+254700000000',verification_source:'Direct verification',verified_at:now.toISOString()}],
    emergency_contacts:[{role:'Operations desk',name:'Duty officer',phone:'+254700000001',email:'desk@example.test',verified_at:now.toISOString()}],
    communications_plan:{primary_method:'Sonalit Ops Comms',itinerary_update_time:'18:00',daily_report_time:'20:00'},
    future_intentions:'Review the next movement plan at the daily briefing.',
    ...overrides,
  };
}

describe('SJM mission dossier validation',()=>{
  test('accepts a complete task order, dated threat assessment and operational reference set',()=>{
    const result=validateDossier(validDossier());
    expect(result.missing).toEqual([]);
    expect(result.value.task_order.deliverables.map(item=>item.due_local_time)).toEqual(['18:00','20:00']);
    expect(result.value.threat_assessment.level).toBe('MODERATE');
    expect(result.value.key_locations).toHaveLength(1);
    expect(result.value.emergency_contacts).toHaveLength(1);
  });

  test('rejects missing mandate, stale assessment, unverified references and invalid deliverable time',()=>{
    const input=validDossier({
      task_order:{task_number:'',task_name:'',service:'',proposed_start_date:'2026-12-14',probable_end_date:'2026-12-13',scope:'',deliverables:[{name:'Daily report',due_local_time:'25:00'}]},
      threat_assessment:{level:'UNKNOWN',assessed_at:new Date().toISOString(),review_due_at:new Date(Date.now()-1000).toISOString(),summary:''},
      key_locations:[],emergency_contacts:[],threat_assessment:{level:'UNKNOWN',assessed_at:new Date().toISOString(),review_due_at:new Date(Date.now()-1000).toISOString(),summary:'',sources:[]},
    });
    const result=validateDossier(input);
    expect(result.missing).toEqual(expect.arrayContaining([
      'Task order number','Task name','Service','Valid task dates','Task scope',
      'Valid deliverables (each needs a name and local due time)','Current travel threat assessment',
      'At least one valid key location','At least one valid emergency or escalation contact',
    ]));
  });

  test('requires explicit disposition for every vehicle and equipment check',()=>{
    const incomplete=validateInspection({inspection_date:'2026-12-13',checklist:{fuel:'PASS'}});
    expect(incomplete).toBeNull();
    const checklist=Object.fromEntries(VEHICLE_CHECKS.map(key=>[key,'PASS']));
    const pass=validateInspection({inspection_date:'2026-12-13',checklist});
    expect(pass.result).toBe('PASS');
    checklist.tyres='HOLD';
    const hold=validateInspection({inspection_date:'2026-12-13',checklist});
    expect(hold.result).toBe('HOLD');
  });
});
