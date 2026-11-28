/* Bundled questions and examples. No generated claims or remote content. */
const ProofContent = (() => {
  'use strict';

  const lenses = [
    {
      id: 'decision',
      label: 'A decision you made',
      question: 'When did you choose an approach instead of simply following instructions?',
      followup: 'What choices did you consider? Describe your choice and the evidence you used.'
    },
    {
      id: 'messy-moment',
      label: 'A messy moment',
      question: 'Think of a confusing request, an error, or a busy day. What did you personally do?',
      followup: 'What became clearer or easier afterward? A useful handoff counts, even without a number.'
    },
    {
      id: 'artifact',
      label: 'Something you made',
      question: 'What document, design, analysis, prototype, or tool can you point to?',
      followup: 'Name your part, how you made it, and who used it. Keep proposals separate from live results.'
    },
    {
      id: 'constraint',
      label: 'A limitation you worked around',
      question: 'When did limited time, money, information, or materials affect your work?',
      followup: 'What did you change because of that limitation? Describe the tradeoff you actually made.'
    },
    {
      id: 'handoff',
      label: 'A better handoff',
      question: 'When did someone rely on your notes, explanation, schedule, or instructions?',
      followup: 'What did you prepare, who needed it, and how do you know it helped them use the work?'
    },
    {
      id: 'pattern',
      label: 'A pattern you noticed',
      question: 'What did you notice in data, feedback, customer questions, or repeated tasks?',
      followup: 'Explain how you checked the pattern and what you did with it. An observation is not a proven cause.'
    },
    {
      id: 'reliability',
      label: 'A responsibility people trusted you with',
      question: 'What did people count on you to keep accurate, organized, or ready?',
      followup: 'Describe the scope and process. Everyday consistency is evidence when you make it concrete.'
    },
    {
      id: 'learning',
      label: 'A problem you learned to solve',
      question: 'What could you do by the end of a project that you could not do at the beginning?',
      followup: 'Point to a specific application of the skill. Name any guidance you still needed.'
    },
    {
      id: 'team',
      label: 'Your part in a team',
      question: 'What work or decision was specifically yours in a shared project?',
      followup: 'Separate your contribution from the team result. Helping a team succeed does not require claiming all its work.'
    },
    {
      id: 'community',
      label: 'Work outside a job title',
      question: 'Where have you organized, explained, translated, cared for, or coordinated something in your community?',
      followup: 'Describe the real responsibility and your contribution using a role you can comfortably explain.'
    }
  ];

  const verbs = [
    {label: 'Research and investigate', words: ['Researched', 'Interviewed', 'Surveyed', 'Observed', 'Compared', 'Reviewed', 'Investigated', 'Synthesized']},
    {label: 'Analyze and check', words: ['Analyzed', 'Calculated', 'Classified', 'Evaluated', 'Reconciled', 'Validated', 'Tested', 'Audited']},
    {label: 'Create and develop', words: ['Created', 'Designed', 'Developed', 'Drafted', 'Built', 'Modeled', 'Prototyped', 'Adapted']},
    {label: 'Explain and communicate', words: ['Presented', 'Explained', 'Documented', 'Edited', 'Translated', 'Summarized', 'Demonstrated', 'Clarified']},
    {label: 'Organize and deliver', words: ['Organized', 'Scheduled', 'Coordinated', 'Prepared', 'Maintained', 'Tracked', 'Processed', 'Implemented']},
    {label: 'Support and collaborate', words: ['Supported', 'Assisted', 'Facilitated', 'Collaborated', 'Guided', 'Mentored', 'Trained', 'Responded']},
    {label: 'Improve a process', words: ['Revised', 'Standardized', 'Simplified', 'Consolidated', 'Troubleshot', 'Streamlined', 'Updated', 'Resolved']},
    {label: 'Technical and practical work', words: ['Configured', 'Programmed', 'Assembled', 'Measured', 'Mapped', 'Visualized', 'Recorded', 'Inspected']}
  ];

  const examples = [
    {
      label: 'Marketing (fictional)',
      before: 'Helped with a social media campaign.',
      after: 'Developed a four-week content calendar and six campaign mockups for a class proposal, using survey findings to choose the content themes.',
      why: 'Names the student contribution, method, and deliverable. A proposal demonstrates planning without claiming sales from a campaign that never ran.'
    },
    {
      label: 'Business and retail (fictional)',
      before: 'Responsible for inventory.',
      after: 'Organized weekly stock checks across four product categories and documented discrepancies for the shift lead.',
      why: 'Makes routine work visible through scope and a useful handoff. It does not invent a reduction in inventory loss.'
    },
    {
      label: 'Analytics (fictional)',
      before: 'Good at Excel and data analysis.',
      after: 'Cleaned a course survey dataset in Excel, checked duplicate responses, and built pivot tables to compare preferences across three student groups.',
      why: 'Shows what happened inside the tool. Specific tasks tell a reader more than a proficiency label.'
    },
    {
      label: 'Engineering (fictional)',
      before: 'Worked on a team design project.',
      after: 'Modeled a prototype housing in CAD and documented three design revisions based on team fit tests.',
      why: 'Separates one contribution from the team project and identifies the evidence behind the revisions.'
    },
    {
      label: 'Humanities (fictional)',
      before: 'Strong research and communication skills.',
      after: 'Compared eight primary sources for a local history project and prepared an annotated exhibit guide for a campus presentation.',
      why: 'Makes research and communication observable through the materials examined and the work delivered.'
    },
    {
      label: 'Science (fictional)',
      before: 'Participated in laboratory work.',
      after: 'Recorded measurements for a course experiment and checked missing entries against the laboratory notebook before preparing the results table.',
      why: 'Explains a specific contribution to data quality without claiming ownership of the whole experiment or its findings.'
    },
    {
      label: 'Education (fictional)',
      before: 'Helped students learn.',
      after: 'Prepared fraction practice activities for a supervised tutoring session and revised the instructions after observing where learners needed clarification.',
      why: 'Shows preparation, observation, and a concrete revision. It does not infer an improvement in test scores.'
    },
    {
      label: 'Community and languages (fictional)',
      before: 'Bilingual and organized.',
      after: 'Translated event instructions into Spanish and maintained a volunteer schedule for a neighborhood supply distribution.',
      why: 'Uses community work to show language skills and coordination through actual responsibilities.'
    },
    {
      label: 'Computing (fictional)',
      before: 'Made an application.',
      after: 'Built a local budget tracker in JavaScript and tested its calculations with sample transactions before sharing the prototype with classmates.',
      why: 'Names the implementation, testing method, and project stage. A prototype is useful evidence without implying production adoption.'
    },
    {
      label: 'Design (fictional)',
      before: 'Creative and detail oriented.',
      after: 'Designed two event flyer layouts and revised typography and spacing after a peer readability review.',
      why: 'Connects design choices to a review process rather than using a personality claim as evidence.'
    },
    {
      label: 'Simulated campaign (fictional)',
      before: 'Ran a digital ad campaign that drove sales.',
      after: 'Structured a simulated paid-search campaign with three audience segments, keyword ad groups, and a $2,000 practice budget allocation, documenting the target KPIs in a measurement brief.',
      why: 'Shows real marketing judgment—segmentation, budget tradeoffs, and KPI design—while keeping the simulation honest instead of claiming live revenue.'
    },
    {
      label: 'Hospitality & food service (fictional)',
      before: 'Worked as a shift barista and helped customers.',
      after: 'Coordinated morning rush drink preparation and restocking checklists across a three-person counter team, and walked two new hires through opening procedures.',
      why: 'Turns everyday part-time work into visible evidence of reliability, workflow coordination, and peer training without exaggerating the role.'
    }
  ];

  const projects = [
    {
      category: 'Marketing',
      title: 'Audience decision brief',
      prompt: 'Choose an existing product or campus service. Compare two plausible audiences using materials you already have, identify what is known versus assumed, and write a one-page recommendation. Save the comparison and explain why you chose one audience. Label the work as a practice proposal.'
    },
    {
      category: 'Marketing',
      title: 'Campaign measurement plan',
      prompt: 'Take a class campaign idea and define its objective, audience, budget allocation, and three measures you would use to evaluate it. Explain how each measure connects to the objective. Save the plan as evidence of campaign design, not evidence of performance.'
    },
    {
      category: 'Marketing',
      title: 'Creative comparison',
      prompt: 'Create two versions of a message for the same audience. Annotate what you changed, why, and how you would test the difference. Keep the drafts and rationale. Without a real test, describe this as a creative proposal rather than a winning version.'
    },
    {
      category: 'Business',
      title: 'A clearer operating checklist',
      prompt: 'Map a recurring task you know well, such as preparing a club meeting or managing a shared schedule. Create a checklist and test it on the next permitted occasion. Record which instructions needed revision and keep both versions.'
    },
    {
      category: 'Business',
      title: 'Cost comparison model',
      prompt: 'Compare two options for a small event or project using prices you already have. Build a spreadsheet that separates fixed costs, variable costs, and assumptions. Check the formulas with a second scenario. Save the model and the decision it supports; do not describe hypothetical savings as realized savings.'
    },
    {
      category: 'Analytics',
      title: 'A reproducible data cleanup',
      prompt: 'Use a class dataset or clearly labeled sample rows. Document duplicate, missing, and inconsistent values; clean them with a repeatable process; and make one useful table or chart. Keep a change log so another person can reproduce your work.'
    },
    {
      category: 'Computing',
      title: 'One small local tool',
      prompt: 'Build a calculator, tracker, or form that runs locally. Write down the task it addresses, test normal and edge cases, and prepare a short usage guide. Save the code and test notes. Describe the tool as a prototype until you have evidence of actual use.'
    },
    {
      category: 'Engineering',
      title: 'A documented design tradeoff',
      prompt: 'Choose a course design problem. Compare two approaches against the same constraints, build a permitted model or diagram, and document why you selected one. Keep the comparison and any test notes so you can explain your decision.'
    },
    {
      category: 'Humanities',
      title: 'A source comparison for a reader',
      prompt: 'Compare several sources you already have on one narrow question. Identify agreement, disagreement, and limitations, then create an annotated guide for a specific audience. Save your source notes and explain the choices behind the guide.'
    },
    {
      category: 'Science',
      title: 'A traceable results table',
      prompt: 'Use an existing course dataset. Prepare a results table with units, missing-data notes, and a record of any calculations. Check it against the original data and write a short explanation of what the table supports and what it does not establish.'
    },
    {
      category: 'Education',
      title: 'Instructions that survive a first reading',
      prompt: 'Create a short learning activity for a topic you understand. Ask a willing peer to follow the instructions, note where clarification was needed, and revise them. Keep the activity and revision notes. Describe the observed feedback rather than assuming a learning gain.'
    },
    {
      category: 'Design',
      title: 'A readability revision',
      prompt: 'Revise a flyer, slide, or information sheet you are allowed to edit. Compare the original and revised hierarchy, wording, and spacing. Ask a willing peer what they notice first and what remains unclear. Save the annotated comparison and feedback.'
    },
    {
      category: 'Community',
      title: 'A practical bilingual guide',
      prompt: 'Create a short bilingual guide for an event or everyday process you know. Have a fluent reviewer check the meaning and usability, then record the revisions. Keep the final guide and describe your translation and review process accurately.'
    },
    {
      category: 'All majors',
      title: 'A handoff someone else can use',
      prompt: 'Document a project you have completed so another person can find the files, understand the decisions, and continue the work. Ask a willing peer to locate one item using only your guide. Revise the unclear steps and keep the guide as evidence of practical communication.'
    }
  ];

  const practiceLevels = [
    {value: '', label: 'Choose a practice description'},
    {value: 'guided', label: 'Used with guidance'},
    {value: 'independent', label: 'Applied independently'},
    {value: 'repeated', label: 'Applied across several projects'},
    {value: 'taught', label: 'Explained or taught to others'}
  ];

  const statuses = [
    {value: 'coursework', label: 'Coursework'},
    {value: 'proposal', label: 'Proposal'},
    {value: 'simulation', label: 'Simulation'},
    {value: 'prototype', label: 'Prototype'},
    {value: 'tested', label: 'Tested'},
    {value: 'live', label: 'Live or in use'},
    {value: 'ongoing', label: 'Ongoing work'},
    {value: 'completed', label: 'Completed work'}
  ];

  const attribution = [
    {value: 'personal', label: 'My own contribution'},
    {value: 'team', label: 'A shared team contribution'},
    {value: 'support', label: 'I supported this work'}
  ];

  const tips = {
    discover: 'Start with one real moment. What did you make, change, explain, or keep working? You can add the details later.',
    details: 'Use contact details you check regularly. City and state are enough; add a portfolio only when you are comfortable sharing the work.',
    education: 'Early in your career, a course project can show what you are ready to do. Name your degree or program and use Expected for a future graduation date.',
    library: 'Keep more evidence than one resume needs. Separate your contribution from a team result, and identify a proposal or simulation as such.',
    versions: 'Choose evidence for this opportunity. A phrase match helps you find a card; you decide whether that card really supports the requirement.',
    skills: 'Connect a skill to work you can explain or demonstrate. Your practice level describes your experience, not a test score or permanent label.',
    interview: 'Practice explaining the work behind your own words. What was yours, how do you know, and what did you learn? Private preparation stays separate from your resume.',
    finish: 'Read the export as someone meeting you for the first time. Keep the strongest relevant evidence, then check the final page breaks before sharing it.'
  };

  const guide = [
    {
      id: 'scan',
      label: '1. The 10-second scan',
      title: 'How recruiters and hiring teams actually read your resume',
      lead: 'A resume is not an autobiography—it is a curated argument that you can do the job. Reviewers scan the first screen in 6 to 10 seconds looking for relevance, clarity, and proof before reading every word.',
      formula: 'Clear single-column layout + Recognizable headings + Concrete action-first bullets = Fast human & software comprehension',
      points: [
        {
          heading: 'Design for both software (ATS) and tired human eyes',
          body: 'Applicant tracking systems parse standard headings (Education, Experience, Projects, Skills) and single-column text reliably. Multi-column graphic templates, skill progress bars, and text boxes often scramble reading order and slow down human reviewers.'
        },
        {
          heading: 'Busting the "ATS secret score" myth',
          body: 'Do not stuff buzzwords or hide keywords. Recruiters search for concrete tools and methods, then read your bullets to verify where you actually used them. A keyword in your Skills section only convinces a reader when a bullet above shows it in action.'
        },
        {
          heading: 'Curate ruthlessly—keep everything in your bank, show the best subset',
          body: 'Keep 15 or 20 contribution cards in Proof over college, then select the 5 to 8 strongest, most relevant bullets for a focused one-page resume. Every weak filler bullet steals attention from your best work.'
        }
      ],
      dos: [
        'Lead the top half of page 1 with your strongest relevant section (Projects can go above Experience if your coursework matches the internship better than a part-time job).',
        'Make role titles, organizations, dates, and stage labels (Proposal, Simulation) effortless to scan.',
        'Save your final submission with your name in the filename, such as Jordan-Rivera-Marketing-Intern-Resume.pdf.'
      ],
      donts: [
        'Use skill rating bars ("85% Excel"), headshots, icons, or multi-column sidebars on US student resumes.',
        'Include street addresses, high school clubs (once you have college/work evidence), or "References available upon request."',
        'Treat every resume submission identically when two roles care about different strengths.'
      ]
    },
    {
      id: 'anatomy',
      label: '2. Stellar bullets',
      title: 'The 4-part anatomy of a shining resume bullet',
      lead: 'Weak bullets describe what your job title was supposed to do ("Responsible for social media"). Stellar bullets show what changed because you were there.',
      formula: '[Direct Action Verb] + [Specific Work & Scope] + [How: Tool, Method, or Constraint] + [Deliverable, Use, or Observed Result]',
      progressions: [
        {
          context: 'Course marketing project',
          weak: 'Helped my group with research and a marketing campaign.',
          solid: 'Surveyed students and created social media mockups for a class marketing proposal.',
          stellar: 'Analyzed 86 student survey responses in Excel pivot tables to identify three purchase barriers; presented pricing and content recommendations to the café owner.',
          why: 'Replaces "helped my group" with personal ownership, names the exact method (Excel pivot tables) and sample size (86), and ends with a real deliverable and audience.'
        },
        {
          context: 'Part-time retail or food service job',
          weak: 'Worked register, stocked shelves, and helped customers.',
          solid: 'Managed product inventory checks and trained new associates on customer returns.',
          stellar: 'Organized weekly stock checks across four product categories, flagged discrepancies for the shift lead, and wrote a one-page returns guide used to onboard two new hires.',
          why: 'Shows operational discipline, scope (weekly, four categories), communication upward, and a tangible improvement others adopted—without inventing fake sales growth.'
        },
        {
          context: 'Student club or community event',
          weak: 'Assisted with club networking night and greeted guests.',
          solid: 'Coordinated registration and bilingual check-in materials for a campus networking event.',
          stellar: 'Coordinated check-in logistics and bilingual registration materials for a 70-attendee student-employer networking night, keeping arrival sign-in moving within a 20-minute window.',
          why: 'Quantifies scale (70 attendees, 20-minute window) and turns a hospitality task into visible operations and communication evidence.'
        }
      ]
    },
    {
      id: 'quantify',
      label: '3. Quantifying honestly',
      title: 'Six ethical ways to show scope & impact (even without revenue)',
      lead: 'Students often freeze when told to "quantify every bullet" because class projects and part-time shifts rarely come with revenue or ROI dashboards. You never need to invent percentages—use real, observable dimensions of your work.',
      points: [
        {
          heading: '1. Volume & Count (How many?)',
          body: 'Count what you actually handled: 86 survey responses, 4 product categories, 8 primary sources, 6 campaign mockups, 12 lab samples, or 35 customer inquiries per weekend shift.'
        },
        {
          heading: '2. Frequency & Cadence (How often?)',
          body: 'Consistency proves reliability: weekly stock audits, daily opening checklists across a 16-week semester, or biweekly budget reconciliations.'
        },
        {
          heading: '3. Audience & Stakeholders (For whom?)',
          body: 'Name who relied on your work: presented to a local business owner, onboarding guide for 2 new hires, bilingual instructions for 70 attendees, or weekly summary for a 5-person officer board.'
        },
        {
          heading: '4. Constraints & Tradeoffs (Under what limits?)',
          body: 'Real work has limits: stayed within a $450 club budget, turned around revisions in 24 hours, or consolidated 3 inconsistent spreadsheets.'
        },
        {
          heading: '5. Quality & Verification (How did you check it?)',
          body: 'Professionals check their work: removed duplicate survey entries, tested calculator edge cases against 15 sample transactions, or revised flyer hierarchy after peer readability feedback.'
        },
        {
          heading: '6. Handoff & Adoption (Who used it afterward?)',
          body: 'If someone actually used what you made—a template adopted by next semester’s treasurer, a checklist posted at the front counter—that is strong, honest proof of impact.'
        }
      ]
    },
    {
      id: 'student-work',
      label: '4. Class & shift work',
      title: 'Turning coursework, simulations, and everyday jobs into gold',
      lead: 'Early-career employers know you are a student. They are not looking for executive titles—they are looking for evidence of how you think, organize, collaborate, and follow through.',
      points: [
        {
          heading: 'Simulations & class proposals: claim the rigor, label the stage',
          body: 'In an advertising simulator or capstone proposal, your audience rationale, keyword structure, budget allocation, and KPI plan are real analytical work. Label the entry Proposal or Simulation so you never imply live revenue, then explain your decisions confidently.'
        },
        {
          heading: 'Group projects: replace "We" with your real slice',
          body: 'You do not have to claim the whole team’s project to sound impressive. Naming your exact slice ("Built the cost comparison model and stress-tested two pricing assumptions for a 4-person capstone team") sounds far more credible to interviewers.'
        },
        {
          heading: 'Campus, retail, hospitality & family work: highlight reliability',
          body: 'Handling rush-hour orders, opening or closing a store, translating for community members, or managing a family business schedule demonstrates composure, trust, and operations—skills every internship supervisor values.'
        }
      ],
      dos: [
        'Create a dedicated Projects section so strong class capstones and independent prototypes stand alongside paid jobs.',
        'Keep artifacts (slides, clean spreadsheets, mockups, checklists) noted in your private Evidence field so you can reference or show them.',
        'Use past tense for completed courses/roles and present tense for ongoing roles.'
      ],
      donts: [
        'Write course catalog numbers ("Completed project for MKT 3342") without naming the topic or project.',
        'Report simulated simulator clicks or hypothetical proposal ROI as if real money changed hands.',
        'Leave off a part-time job because it wasn’t in your major—frame the transferable responsibility instead.'
      ]
    },
    {
      id: 'tailoring',
      label: '5. Tailoring & skills',
      title: 'Tailoring each version and proving your skills',
      lead: 'A general resume tries to speak to everyone and convinces no one. Tailoring takes 10 minutes once your Evidence Collection is built—and never requires exaggerating.',
      points: [
        {
          heading: 'Read the posting like a problem list',
          body: 'Pull 3 to 5 core responsibilities from the internship description in Step 06 (Resume versions). Link each requirement to a contribution card you actually have, then include those cards in this version.'
        },
        {
          heading: 'Adapt emphasis, never facts',
          body: 'The same class project can emphasize Excel data cleaning and pivot tables for an Analytics internship, or audience insights and messaging mockups for a Brand Marketing internship—using Version Wording while keeping your shared bullet intact.'
        },
        {
          heading: 'Write skills with concrete context',
          body: 'Instead of bare buzzwords ("Data analysis, Microsoft Office, Leadership"), name demonstrable tools and sub-skills: "Excel (pivot tables, XLOOKUP)", "Qualtrics (survey design)", "Canva (campaign mockups)", "Spanish (conversational)".'
        }
      ]
    },
    {
      id: 'interview',
      label: '6. Interview stories',
      title: 'The 60-second STAR + Lesson interview blueprint',
      lead: 'Every bullet on your resume is an invitation for an interviewer to say, "Walk me through how you did that." When your bullets come from real evidence, interviews become much easier.',
      formula: '15% Situation & Task (10s)  →  55% Your Action & Tradeoff (35–45s)  →  30% Result & Lesson (15–25s)',
      points: [
        {
          heading: 'Keep the setup brief (15%)',
          body: 'Students often spend 45 seconds explaining the class rules or company background. Give two crisp sentences: who needed the work and what problem or goal you faced.'
        },
        {
          heading: 'Spend most of your time on your actions and judgment calls (55%)',
          body: 'Walk through what you personally did, what tool or method you chose, and one decision or tradeoff you navigated ("We only had one week of survey time, so I narrowed the questionnaire to 8 focused questions...").'
        },
        {
          heading: 'Land the deliverable and what you learned (30%)',
          body: 'State what you delivered, how you know it helped, and one honest takeaway—especially for class proposals or simulations ("In a live launch, the first metric I would monitor is...").'
        }
      ]
    }
  ];

  const practiceLab = [
    {
      id: 'sim-ads',
      topic: 'Class simulation · Honesty + rigor',
      scenario: 'In your Digital Marketing course, you used an ad simulator to plan a $2,000 search campaign for a campus bookstore. No real money was spent.',
      draft: 'Ran a Google Ads campaign with a $2,000 budget that drove conversions for the campus bookstore.',
      options: [
        {
          text: 'Participated in a digital marketing class simulation focused on Google Ads and keyword research.',
          verdict: 'vague',
          feedback: 'Honest about the simulation, but "participated in" hides all your actual decisions, structure, and deliverables.'
        },
        {
          text: 'Structured a simulated paid-search campaign across three student audience segments and a $2,000 practice budget, documenting keyword ad groups and target conversion KPIs in a measurement brief.',
          verdict: 'stellar',
          feedback: 'Stellar! It showcases real marketing judgment—segmentation, budget allocation, keyword structure, and KPI planning—while keeping "simulated" and "practice budget" 100% transparent.'
        },
        {
          text: 'Generated a 28% conversion lift and $6,400 in projected bookstore revenue managing a $2,000 Google Ads campaign.',
          verdict: 'overclaim',
          feedback: 'Risky overclaim. Presenting simulator outputs as live conversions or revenue can quickly unravel when an interviewer asks how sales were tracked.'
        }
      ]
    },
    {
      id: 'part-time',
      topic: 'Part-time job · Everyday reliability',
      scenario: 'You work 15 hours a week at a busy café counter, restocking during morning rush and helping train two new baristas on opening tasks.',
      draft: 'Hardworking barista responsible for customer service, restocking, and helping new coworkers.',
      options: [
        {
          text: 'Coordinated morning-rush counter restocking across a three-person shift team and walked two new hires through opening sanitation and register checklists.',
          verdict: 'stellar',
          feedback: 'Stellar! It replaces the self-label "hardworking" with observable proof: rush-hour coordination, team size, concrete checklists, and peer onboarding.'
        },
        {
          text: 'Delivered fast, friendly customer service in a dynamic, fast-paced café environment as a dedicated team player.',
          verdict: 'vague',
          feedback: 'Buzzword-heavy ("dynamic, fast-paced, dedicated team player") without naming a single concrete action, scope, or handoff.'
        },
        {
          text: 'Responsible for making drinks, restocking supplies, and training staff during morning shifts.',
          verdict: 'vague',
          feedback: 'Clearer than buzzwords, but reads like a generic job description ("Responsible for...") rather than your personal contribution.'
        }
      ]
    },
    {
      id: 'team-data',
      topic: 'Group project · Owning your slice',
      scenario: 'In a 4-person Business Analytics team, your specific job was cleaning 210 messy survey rows in Excel and building pivot tables comparing commuter vs. residential students.',
      draft: 'We worked together in Excel to analyze survey data and present our group project.',
      options: [
        {
          text: 'Led end-to-end statistical research and strategy for a university transportation study.',
          verdict: 'overclaim',
          feedback: 'Overstates your role and hides the actual Excel work you can confidently demonstrate if asked a technical follow-up.'
        },
        {
          text: 'Used Excel to help my team clean data and make charts for our final presentation.',
          verdict: 'vague',
          feedback: 'Starts weakly ("Used Excel to help...") and leaves out dataset size, what was cleaned, and what comparison you built.'
        },
        {
          text: 'Cleaned 210 student survey records in Excel and built pivot tables comparing commuter and residential transit habits for a four-person team presentation.',
          verdict: 'stellar',
          feedback: 'Stellar! Credits the four-person team honestly while making your exact analytical contribution, dataset size, and tool technique unmistakable.'
        }
      ]
    },
    {
      id: 'skills-entry',
      topic: 'Skills section · Proof over fluff',
      scenario: 'You have used Excel for VLOOKUP and pivot tables in two courses, Canva for club flyers, and speak conversational Spanish.',
      draft: 'Skills: Microsoft Office, Hard worker, Communication, Problem solving, Social media, Spanish (90%)',
      options: [
        {
          text: 'Tools: Excel (pivot tables, VLOOKUP), Canva (event layouts) | Languages: English (fluent), Spanish (conversational)',
          verdict: 'stellar',
          feedback: 'Stellar! Specific sub-skills inside parentheses tell a recruiter exactly what you can do on day one, and conversational/fluent labels beat arbitrary percentages.'
        },
        {
          text: 'Skills: Expert in Excel, Advanced Communication, Creative Design, Team Leadership, Bilingual',
          verdict: 'overclaim',
          feedback: 'Self-graded labels like "Expert" invite tough technical grilling, while trait words like "Advanced Communication" belong in your bullets as stories, not as skill labels.'
        },
        {
          text: 'Skills: Computers, Spreadsheets, Graphic Design, Languages',
          verdict: 'vague',
          feedback: 'Too broad—recruiters search for specific tool names (Excel, Canva, Spanish) rather than general categories.'
        }
      ]
    },
    {
      id: 'no-numbers',
      topic: 'No metrics available · Showing real value',
      scenario: 'As club secretary, you noticed new members kept asking where meeting slides and forms lived, so you organized one shared Google Drive folder with a 1-page quick-start index.',
      draft: 'Organized the club Google Drive folder for members.',
      options: [
        {
          text: 'Boosted club productivity by 50% by reorganizing the shared Google Drive.',
          verdict: 'overclaim',
          feedback: 'Invented percentages ("50% productivity") immediately sound guessed when nobody measured time before and after.'
        },
        {
          text: 'Restructured the club’s shared Google Drive and created a one-page quick-start index so incoming officers and members could locate event templates and forms in one place.',
          verdict: 'stellar',
          feedback: 'Stellar! Even with zero numbers, it shows initiative, what you built (a one-page quick-start index), and who benefited (incoming officers and members).'
        },
        {
          text: 'Maintained various club files and folders throughout the semester.',
          verdict: 'vague',
          feedback: '"Various club files" hides the problem you spotted and the useful index you created.'
        }
      ]
    }
  ];

  const stepGuides = {
    discover: {
      title: 'How to uncover experiences worth sharing',
      summary: 'You do not need a prestigious internship to start. Employers look for moments where you solved a problem, kept a process reliable, or made something useful.',
      bullets: [
        'Look beyond job titles: a single class capstone, lab report, retail rush workflow, club event, or family business schedule can yield 2 or 3 strong bullets.',
        'Start messy: write plain words like "fixed the confusing sign-up sheet" first—you will polish the phrasing in Step 04.',
        'Want to see how a finished student project looks first? Open the Working Example below to explore every tab safely.'
      ]
    },
    details: {
      title: 'What belongs at the top of a student resume',
      summary: 'Your header should make reaching you effortless in one glance without wasting vertical space.',
      bullets: [
        'Use a reliable personal or university email and City, State (full street addresses are unnecessary for privacy and space).',
        'Clean up LinkedIn URLs (e.g., linkedin.com/in/your-name) and test portfolio links in an incognito window before sharing.',
        'Should you add a Summary? Leave it blank if your resume is tight on space; add a crisp 1–2 line focus when tailoring to a specific internship or connecting experiences across different fields.'
      ]
    },
    education: {
      title: 'Making your education section work harder',
      summary: 'For students and recent graduates, Education often sits at the top and gives employers immediate context for your timeline and preparation.',
      bullets: [
        'Write "Expected May 2027" (not a start-to-present range) so recruiters immediately know your internship or full-time eligibility window.',
        'List 3 to 5 relevant courses by human-readable title ("Marketing Research, Business Analytics")—never bare catalog codes ("MKT 3340").',
        'GPA rule of thumb: include it with the scale (e.g., 3.6 / 4.0) when it strengthens your candidacy (often 3.3+ or major GPA), or leave it blank cleanly.'
      ]
    },
    library: {
      title: 'Formula: Weak duty → Shining evidence bullet',
      summary: 'Aim for [Direct Action Verb] + [What & Scope] + [How: Tool or Method] + [Deliverable or Who Used It]. Keep all your bullets here; check only the ones that fit the active version.',
      bullets: [
        'Instead of "Responsible for club social media," try: "Created a four-week Instagram content calendar and six Canva graphics to promote a 70-attendee networking night."',
        'Separate multi-part experiences into 2–3 focused cards rather than cramming everything into one 55-word paragraph.',
        'Mark Coursework, Proposals, Simulations, and Prototypes accurately—honest framing builds trust in interviews.'
      ]
    },
    skills: {
      title: 'Listing skills you can actually defend',
      summary: 'Treat your Skills section as an index of tools, methods, and languages backed by your evidence cards—not a list of personality adjectives.',
      bullets: [
        'Add concrete sub-skills in parentheses: "Excel (pivot tables, XLOOKUP)" or "Canva (social mockups, print flyers)" beats "Microsoft Office."',
        'Skip soft-skill labels like "Hardworking, Team player, Detail-oriented"—prove those qualities through stories in your bullets instead.',
        'Use Additional Highlights below for verifiable certifications (e.g., Google Analytics Certification), scholarships, or case competitions.'
      ]
    },
    versions: {
      title: 'How to tailor a resume in 10 minutes',
      summary: 'One master Evidence Collection can power a Marketing resume, an Operations resume, and a Campus Job resume without rewriting from scratch.',
      bullets: [
        'Paste the internship description below and click "Pull lines from description" to turn its bullet points into a checklist.',
        'Connect each requirement to a real card in your library, then use "Edit wording for this version" to highlight the relevant tool or outcome.',
        'Reorder sections in Step 08 so your most relevant evidence (such as Projects vs. Experience) appears in the top half of page 1.'
      ]
    },
    interview: {
      title: 'Turning bullets into natural 60-second answers',
      summary: 'Use the 15 / 55 / 30 pacing rule so you don’t get lost in background details when an interviewer asks about a line on your resume.',
      bullets: [
        '15% Situation & Task (~10s): Briefly state the context and goal.',
        '55% Your Action & Decision (~35–45s): Focus on what you personally built, analyzed, or decided—and why you chose that approach.',
        '30% Result & Lesson (~15–25s): Share what you delivered, how you know it helped, and what you would test or refine next time. Try "Hide notes while speaking" below to rehearse from memory!'
      ]
    },
    finish: {
      title: 'The final 60-second recruiter check',
      summary: 'Before submitting, read your resume top-to-bottom as a stranger who only has 10 seconds on the first pass.',
      bullets: [
        'Check verb variety: avoid starting three bullets in a row with the same word ("Created...", "Created...", "Created...").',
        'Keep most student resumes to one crisp page—use Compact spacing or uncheck less-relevant bullets if a few lines spill onto page 2.',
        'Open your downloaded .docx in Word or Google Docs (or Print / Save PDF) to verify final page breaks, then save with your name in the filename.'
      ]
    }
  };

  const sampleAnnotations = [
    {
      part: 'Header & Contact',
      why: 'Clean city/state, professional email, phone, and a tidy LinkedIn URL—no street address, icons, or clutter that could confuse ATS parsers.'
    },
    {
      part: 'Education & Coursework',
      why: 'Uses "Expected May 2027" so internship eligibility is instant, and names upper-level course titles ("Marketing Research") rather than opaque catalog codes.'
    },
    {
      part: 'Honest Stage Labels (Proposal / Simulation)',
      why: 'Coursework projects are clearly labeled Proposal or Simulation in the subtitle. Jordan showcases real analytical rigor without pretending a class exercise was a paid client launch.'
    },
    {
      part: 'Scope Without Hype',
      why: 'Numbers like "86 student survey responses", "four product categories", "$2,000 practice budget", and "70 attendees" prove concrete scale without inventing fake revenue percentages.'
    },
    {
      part: 'Part-Time Work Elevated',
      why: 'Instead of "worked retail register," the Valley Outfitters bullets highlight inventory accuracy across categories and a 1-page returns guide adopted by two new hires.'
    },
    {
      part: 'Parenthetical Skills Backed by Bullets',
      why: 'Every tool and method ("Excel (pivot tables, XLOOKUP)", "Canva", "Survey design & analysis") connects directly to a bullet above so a recruiter sees immediate proof.'
    },
    {
      part: 'Two Tailored Versions',
      why: 'Switch between "General resume" and "Digital Marketing Internship" to see how Jordan reorders Projects above Experience, adds a focused summary, and adapts wording for a target posting.'
    }
  ];

  return Object.freeze({lenses, verbs, examples, projects, practiceLevels, statuses, attribution, tips, guide, practiceLab, stepGuides, sampleAnnotations});
})();
