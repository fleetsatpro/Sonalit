'use strict';

const { __test: { validateDossier, validateInspection, validateDailyTaskReport, validateIncidentCommandEvent, hasPriorSocNotification, eventTimeNotFuture, eventTimeAtOrAfter, missionDossierRevisionForViewer, VEHICLE_CHECKS, NOT_APPLICABLE_CHECKS } } = require('../src/routes/sjmMissionDossier');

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
      risk_register:[{
        reference:'RISK-01',category:'road_security',
        scenario:'Roadside criminal activity may disrupt planned inter-city movements.',
        area_or_route:'Approved route and immediate approaches',
        exposed_parties:'Principal travellers, driver and assigned escort',
        likelihood:'POSSIBLE',impact:'MAJOR',inherent_level:'SUBSTANTIAL',
        existing_controls:'Vetted driver, current route review and scheduled check-ins.',
        further_treatment:'Reconfirm route conditions and safe stops before each departure.',
        control_owner:'Duty manager',residual_level:'MODERATE',treatment_status:'IN_PROGRESS',
        evidence_reference:'Country risk update',review_trigger:'Reassess before departure and after any relevant incident.',
      }],
    },
    key_locations:[{kind:'hospital',name:'Verified medical facility',address:'Address independently confirmed',phone:'+254700000000',verification_source:'Direct verification',verified_at:now.toISOString()}],
    emergency_contacts:[{role:'SOC',name:'Duty officer',phone:'+254700000001',email:'desk@example.test',verified_at:now.toISOString()}],
    medical_evacuation_plan:{
      primary_provider:{name:'Primary Medical Provider',location:'Verified primary facility',phone:'+254700000010',email:'primary@example.test',verification_source:'Direct provider confirmation',verified_at:now.toISOString(),coverage_notes:'Emergency response availability confirmed.'},
      alternative_provider:{name:'Alternative Medical Provider',location:'Verified alternative facility',phone:'+254700000011',email:'alternate@example.test',verification_source:'Direct provider confirmation',verified_at:now.toISOString(),coverage_notes:'Alternative receiving facility confirmed.'},
      air_ambulance_provider:{name:'Air Ambulance Service',location:'Regional dispatch base',phone:'+254700000012',email:'air@example.test',verification_source:'Provider operations desk confirmed',verified_at:now.toISOString(),coverage_notes:'Activation process and coverage confirmed.'},
      nearest_evacuation_point:{name:'Nearest Suitable Medical Facility',kind:'MEDICAL_FACILITY',location:'Verified location and access route',verification_source:'Direct facility and local access verification',verified_at:now.toISOString(),phone:'+254700000010'},
      response_notes:'Notify the SOC Manager, confirm the nearest suitable receiving facility or airstrip, and maintain regular SITREPs with the SOC.',
    },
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
      threat_assessment:{level:'UNKNOWN',assessed_at:new Date().toISOString(),review_due_at:new Date(Date.now()-1000).toISOString(),summary:'',sources:[]},
      key_locations:[],emergency_contacts:[],
    });
    const result=validateDossier(input);
    expect(result.missing).toEqual(expect.arrayContaining([
      'Task order number','Task name','Service','Valid task dates','Task scope',
      'Valid deliverables (each needs a name and local due time)','Current travel threat assessment',
      'At least one valid key location with source and verification timestamp',
      'At least one emergency contact with a verification timestamp',
      'At least one dated threat-assessment source',
      'A non-empty risk register is required; every entry must have a unique reference, matching dated source, controls, treatment owner and residual assessment',
    ]));
  });

  test('requires verified primary, alternative, air-ambulance and nearest evacuation arrangements plus SOC escalation',()=>{
    const valid=validDossier();
    expect(validateDossier(valid).missing).toEqual([]);
    const noMedical=validDossier({medical_evacuation_plan:{}});
    expect(validateDossier(noMedical).missing).toContain(
      'Verified primary and alternative medical providers, air-ambulance provider, nearest suitable facility or airstrip, and casualty coordination notes',
    );
    const unverified=validDossier({medical_evacuation_plan:{
      ...valid.medical_evacuation_plan,
      primary_provider:{...valid.medical_evacuation_plan.primary_provider,verified_at:''},
    }});
    expect(validateDossier(unverified).missing).toContain(
      'Verified primary and alternative medical providers, air-ambulance provider, nearest suitable facility or airstrip, and casualty coordination notes',
    );
    const noSoc=validDossier({emergency_contacts:[{role:'Operations',name:'Duty officer',phone:'+254700000001',verified_at:new Date().toISOString()}]});
    expect(validateDossier(noSoc).missing).toContain('A verified SOC escalation contact');
  });

  test('requires every material risk to be source-linked, owned and treated',()=>{
    const valid=validDossier();
    const accepted=validateDossier(valid);
    expect(accepted.missing).toEqual([]);
    expect(accepted.value.threat_assessment.risk_register).toHaveLength(1);

    const noRisks=validDossier({threat_assessment:{...valid.threat_assessment,risk_register:[]}});
    expect(validateDossier(noRisks).missing).toContain(
      'A non-empty risk register is required; every entry must have a unique reference, matching dated source, controls, treatment owner and residual assessment',
    );
    const wrongEvidence=validDossier({threat_assessment:{...valid.threat_assessment,risk_register:[{...valid.threat_assessment.risk_register[0],evidence_reference:'Unlisted source'}]}});
    expect(validateDossier(wrongEvidence).missing).toContain(
      'A non-empty risk register is required; every entry must have a unique reference, matching dated source, controls, treatment owner and residual assessment',
    );
    const missingOwner=validDossier({threat_assessment:{...valid.threat_assessment,risk_register:[{...valid.threat_assessment.risk_register[0],control_owner:''}]}});
    expect(validateDossier(missingOwner).missing).toContain(
      'A non-empty risk register is required; every entry must have a unique reference, matching dated source, controls, treatment owner and residual assessment',
    );
  });

  test('validates a DTR with a chronological time-and-location diary',()=>{
    const result=validateDailyTaskReport({
      report_date:'2026-12-13',day_number:2,
      task_update:'Actual movements and client meetings were completed as recorded.',
      issues:'Traffic delay at the second movement; no further exception.',
      future_intentions:'Continue the confirmed programme after the morning briefing.',
      threat_posture:'No material change to the approved threat assessment.',
      activity_log:[
        {event_time:'08:15',location:'Hotel',details:'Vehicle and communications checks completed.',remarks:'Driver confirmed readiness.',party_size:4,party_reference:'IDI principal group A'},
        {event_time:'09:30',location:'Conference venue',details:'Principal party arrived and attended the scheduled session.',remarks:''},
      ],
    });
    expect(result.error).toBeUndefined();
    expect(result.value.activity_log).toHaveLength(2);
    expect(result.value.activity_log[0].event_time).toBe('08:15');
    expect(result.value.activity_log[0].party_size).toBe(4);
    expect(result.value.activity_log[0].party_reference).toBe('IDI principal group A');

    const invalidPartySize=validateDailyTaskReport({
      report_date:'2026-12-13',day_number:2,
      task_update:'Actual movement activities were completed and verified.',
      future_intentions:'Continue the movement programme tomorrow morning.',
      activity_log:[{event_time:'08:00',location:'Airport',details:'The principal party departed.',party_size:1000}],
    });
    expect(invalidPartySize.error).toBe('invalid_daily_task_report');

    const outOfOrder=validateDailyTaskReport({
      report_date:'2026-12-13',day_number:2,
      task_update:'Actual movement activities were completed and verified.',
      future_intentions:'Continue the movement programme tomorrow morning.',
      activity_log:[
        {event_time:'10:00',location:'Hotel',details:'First activity recorded.'},
        {event_time:'08:00',location:'Airport',details:'Earlier activity recorded second.'},
      ],
    });
    expect(outOfOrder.error).toBe('daily_report_diary_not_chronological');
  });

  test('accepts DTR activity linked to completed programme evidence',()=>{
    const result=validateDailyTaskReport({
      report_date:'2026-12-13',day_number:1,
      task_update:'Confirmed movement and handover activities were completed.',
      future_intentions:'Continue with the approved programme and scheduled checks.',
      activity_log:[{
        event_time:'08:00',end_time:'08:45',location:'Airport arrivals',
        details:'Airport arrival and secure transfer — handover completed.',
        remarks:'All travellers accounted for.',
        party_size:2,party_reference:'TRV-001, TRV-002',
        source_type:'PROGRAMME_EXECUTION',
        programme_item_id:'60000000-0000-4000-8000-000000000001',
        source_event_id:'70000000-0000-4000-8000-000000000001',
        actual_start_at:'2026-12-13T05:00:00.000Z',
        actual_end_at:'2026-12-13T05:45:00.000Z',
      }],
    });
    expect(result.error).toBeUndefined();
    expect(result.value.activity_log[0]).toMatchObject({
      source_type:'PROGRAMME_EXECUTION',
      programme_item_id:'60000000-0000-4000-8000-000000000001',
      source_event_id:'70000000-0000-4000-8000-000000000001',
      event_time:'08:00',end_time:'08:45',party_size:2,
    });
  });

  test('rejects untraceable programme execution activity in a DTR',()=>{
    const base={
      report_date:'2026-12-13',day_number:1,
      task_update:'Confirmed movement and handover activities were completed.',
      future_intentions:'Continue with the approved programme and scheduled checks.',
    };
    const activity={
      event_time:'08:00',end_time:'08:45',location:'Airport arrivals',
      details:'Airport arrival and secure transfer — handover completed.',
      source_type:'PROGRAMME_EXECUTION',
      programme_item_id:'60000000-0000-4000-8000-000000000001',
      source_event_id:'70000000-0000-4000-8000-000000000001',
      actual_start_at:'2026-12-13T05:00:00.000Z',
      actual_end_at:'2026-12-13T05:45:00.000Z',
    };
    expect(validateDailyTaskReport({...base,activity_log:[{...activity,source_event_id:null}]}).value).toBeUndefined();
    expect(validateDailyTaskReport({...base,activity_log:[{...activity,end_time:null}]}).value).toBeUndefined();
    expect(validateDailyTaskReport({...base,activity_log:[{...activity,actual_end_at:'not-a-time'}]}).value).toBeUndefined();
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

  test('allows N/A only for conditional equipment and requires a recorded reason',()=>{
    const checklist=Object.fromEntries(VEHICLE_CHECKS.map(key=>[key,'PASS']));
    const optionalKey=[...NOT_APPLICABLE_CHECKS][0];
    checklist[optionalKey]='NOT_APPLICABLE';
    const accepted=validateInspection({
      inspection_date:'2026-12-13',checklist,
      not_applicable_reasons:{[optionalKey]:'Not required for this assignment.'},
    });
    expect(accepted.result).toBe('PASS');
    expect(accepted.not_applicable_reasons[optionalKey]).toBe('Not required for this assignment.');
    expect(validateInspection({inspection_date:'2026-12-13',checklist})).toBeNull();
    expect(validateInspection({
      inspection_date:'2026-12-13',checklist,
      not_applicable_reasons:{[optionalKey]:'   '},
    })).toBeNull();
    const coreCheck={...checklist,tyres:'NOT_APPLICABLE'};
    expect(validateInspection({
      inspection_date:'2026-12-13',checklist:coreCheck,
      not_applicable_reasons:{[optionalKey]:'Not required for this assignment.',tyres:'Tyres not needed.'},
    })).toBeNull();
    expect(validateInspection({
      inspection_date:'2026-12-13',checklist,
      not_applicable_reasons:{fuel:'Fuel was not required.'},
    })).toBeNull();
  });
});


describe('SJM incident command and acknowledgement validation',()=>{
  const at='2026-12-13T12:00:00Z';

  test('accepts a notification event with a recipient reference, channel and timestamp',()=>{
    const result=validateIncidentCommandEvent({
      event_type:'NOTIFICATION_SENT',recipient_role:'SOC',recipient_reference:'SOC duty desk',
      contact_method:'PHONE',occurred_at:at,note:'SOC informed of the incident and current situation.',
    });
    expect(result.error).toBeUndefined();
    expect(result.value.event_type).toBe('NOTIFICATION_SENT');
    expect(result.value.recipient_role).toBe('SOC');
  });

  test('rejects incident command records timestamped in the future beyond clock skew',()=>{
    const now=Date.parse('2026-12-13T12:00:00Z');
    expect(eventTimeNotFuture('2026-12-13T12:05:00Z',now)).toBe(true);
    expect(eventTimeNotFuture('2026-12-13T12:05:01Z',now)).toBe(false);
    expect(eventTimeNotFuture('invalid',now)).toBe(false);
  });

  test('keeps unapproved dossier drafts visible only to managers',()=>{
    const draft={id:'draft-r3',revision:3,status:'DRAFT'};
    const approved={id:'approved-r2',revision:2,status:'APPROVED'};
    expect(missionDossierRevisionForViewer({role:'dispatcher'},draft,approved)).toEqual(draft);
    expect(missionDossierRevisionForViewer({role:'admin'},draft,approved)).toEqual(draft);
    expect(missionDossierRevisionForViewer({role:'driver'},draft,approved)).toEqual(approved);
    expect(missionDossierRevisionForViewer({role:'business_assurance_officer'},draft,approved)).toEqual(approved);
    expect(missionDossierRevisionForViewer({role:'driver'},draft,null)).toBeNull();
  });

  test('does not allow an acknowledgement timestamp to precede its notification',()=>{
    expect(eventTimeAtOrAfter('2026-12-13T12:00:30Z','2026-12-13T12:00:29Z')).toBe(true);
    expect(eventTimeAtOrAfter('2026-12-13T12:00:29Z','2026-12-13T12:00:30Z')).toBe(false);
    expect(eventTimeAtOrAfter('2026-12-13T12:00:30Z','2026-12-13T12:00:30Z')).toBe(true);
    expect(eventTimeAtOrAfter('invalid','2026-12-13T12:00:30Z')).toBe(false);
  });

  test('requires an acknowledgement to reference a valid prior notification identifier',()=>{
    expect(validateIncidentCommandEvent({
      event_type:'ACKNOWLEDGEMENT_RECEIVED',related_event_id:'not-a-uuid',occurred_at:at,note:'Acknowledgement received.',
    }).error).toBe('invalid_incident_command_event');
    expect(validateIncidentCommandEvent({
      event_type:'ACKNOWLEDGEMENT_RECEIVED',related_event_id:'b2b2b2b2-b2b2-42b2-82b2-b2b2b2b2b2b2',occurred_at:at,note:'SOC confirmed receipt and assumed coordination.',
    }).value.related_event_id).toBe('b2b2b2b2-b2b2-42b2-82b2-b2b2b2b2b2b2');
  });

  test('requires a successful SOC notification before a vehicle-breakdown Team Leader decision',()=>{
    const events=[
      {event_type:'NOTIFICATION_SENT',recipient_role:'SOC',occurred_at:'2026-12-13T11:55:00Z'},
      {event_type:'CONTACT_UNREACHABLE',recipient_role:'SOC',occurred_at:'2026-12-13T11:57:00Z'},
      {event_type:'NOTIFICATION_SENT',recipient_role:'CLIENT_SECURITY_POC',occurred_at:'2026-12-13T11:58:00Z'},
    ];
    expect(hasPriorSocNotification(events,'2026-12-13T12:00:00Z')).toBe(true);
    expect(hasPriorSocNotification(events,'2026-12-13T11:54:00Z')).toBe(false);
    expect(hasPriorSocNotification(events.slice(1),'2026-12-13T12:00:00Z')).toBe(false);
    expect(hasPriorSocNotification(events,'not-a-time')).toBe(false);
  });

  test('requires an identifiable decision owner and meaningful decision record',()=>{
    expect(validateIncidentCommandEvent({
      event_type:'DECISION_RECORDED',decision_owner_role:'UNKNOWN',decision_owner_reference:'Team Lead',
      decision_summary:'Move to a safe location.',occurred_at:at,note:'Decision recorded.',
    }).error).toBe('invalid_incident_command_event');
    expect(validateIncidentCommandEvent({
      event_type:'DECISION_RECORDED',decision_owner_role:'TEAM_LEADER',decision_owner_reference:'Team Lead A',
      decision_summary:'Recovery decision approved and communicated to SOC.',occurred_at:at,note:'Decision and rationale recorded.',
    }).value.decision_owner_role).toBe('TEAM_LEADER');
  });

  test('requires a destination reference for medical evacuation events',()=>{
    expect(validateIncidentCommandEvent({
      event_type:'MEDICAL_DESTINATION_CONFIRMED',destination_type:'AIRSTRIP',destination_reference:'',
      occurred_at:at,note:'Suitable evacuation point selected.',
    }).error).toBe('invalid_incident_command_event');
    expect(validateIncidentCommandEvent({
      event_type:'MEDICAL_DESTINATION_CONFIRMED',destination_type:'MEDICAL_FACILITY',
      destination_reference:'Verified primary provider',occurred_at:at,note:'Nearest suitable receiving facility confirmed with SOC Manager.',
    }).value.destination_type).toBe('MEDICAL_FACILITY');
    expect(validateIncidentCommandEvent({
      event_type:'EVACUATION_ACTIVATED',destination_type:'AIR_AMBULANCE',
      destination_reference:'Regional air ambulance provider',occurred_at:at,note:'Air ambulance coordination activated.',
    }).value.event_type).toBe('EVACUATION_ACTIVATED');
  });

  test('rejects missing time, short note and invalid contact method',()=>{
    expect(validateIncidentCommandEvent({
      event_type:'NOTIFICATION_SENT',recipient_role:'SOC',recipient_reference:'SOC desk',
      contact_method:'FAX',occurred_at:at,note:'Notification sent.',
    }).error).toBe('invalid_incident_command_event');
    expect(validateIncidentCommandEvent({
      event_type:'NOTIFICATION_SENT',recipient_role:'SOC',recipient_reference:'SOC desk',
      contact_method:'PHONE',occurred_at:'',note:'Notification sent.',
    }).error).toBe('invalid_incident_command_event');
    expect(validateIncidentCommandEvent({
      event_type:'NOTIFICATION_SENT',recipient_role:'SOC',recipient_reference:'SOC desk',
      contact_method:'PHONE',occurred_at:at,note:'No.',
    }).error).toBe('invalid_incident_command_event');
  });
});

describe('SJM Business Assurance Officer field duties',()=>{
  const { dutyEventAllowed, validateFieldEventInput } = require('../src/services/sjmFieldEvents');

  test('permits assigned BAO coordination and reporting events only',()=>{
    expect(dutyEventAllowed(['business_assurance_officer'],'in_country_security_briefing_completed')).toBe(true);
    expect(dutyEventAllowed(['business_assurance_officer'],'entry_formalities_update')).toBe(true);
    expect(dutyEventAllowed(['business_assurance_officer'],'itinerary_update_submitted')).toBe(true);
    expect(dutyEventAllowed(['business_assurance_officer'],'client_coordination_update')).toBe(true);
    expect(dutyEventAllowed(['business_assurance_officer'],'safety_check_in')).toBe(true);
    expect(dutyEventAllowed(['business_assurance_officer'],'driver_at_pickup')).toBe(false);
    expect(dutyEventAllowed(['business_assurance_officer'],'principal_on_board')).toBe(false);
    expect(dutyEventAllowed(['business_assurance_officer'],'escort_started')).toBe(false);
  });

  test('requires a factual note for BAO coordination updates',()=>{
    for(const eventType of ['in_country_security_briefing_completed','entry_formalities_update','itinerary_update_submitted','client_coordination_update']) {
      expect(validateFieldEventInput(eventType,'').ok).toBe(false);
      expect(validateFieldEventInput(eventType,'Completed; recipient and reference recorded.').ok).toBe(true);
    }
  });
});
