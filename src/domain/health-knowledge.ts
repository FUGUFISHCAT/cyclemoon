import type {HealthPhase} from './cycle-overview.ts';
export const sources=[
 {name:'NHS · PMS',url:'https://www.nhs.uk/conditions/pre-menstrual-syndrome/',year:'2024'},
 {name:'RCOG · Managing PMS',url:'https://www.rcog.org.uk/for-the-public/browse-our-patient-information/managing-premenstrual-syndrome-pms/',year:'页面未明确标示，2026-12-02核验'},
 {name:'Office on Women’s Health · Your menstrual cycle',url:'https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle',year:'页面年份未核实，2026-12-02核验'},
 {name:'WHO · Menstrual health',url:'https://www.who.int/news-room/fact-sheets/detail/menstrual-health',year:'2026'},
 {name:'Robinson等 · 营养干预RCT系统综述',url:'https://pubmed.ncbi.nlm.nih.gov/38684926/',year:'2024在线发表 / 2025卷期'},
 {name:'NICHD · About Menstruation',url:'https://www.nichd.nih.gov/health/topics/menstruation/conditioninfo',year:'页面年份未核实，2026-12-02核验'}
] as const;
const nutrition='均衡饮食即可，不必按阶段服用营养品。食物摄入不等同补充剂治疗。';
const safety='严重疼痛、异常或明显增多的出血，或影响生活的情绪症状，请就医。出血伴晕厥或剧烈不适应及时急诊。';
export type Knowledge={phase:HealthPhase;physical:string;emotional:string;advice:string[];evidence:string;sourceIds:number[];safety:string;notApplicable:string};
const common={safety,notApplicable:'妊娠、产后、围绝经期、激素避孕或其他治疗可能改变出血与周期，日历估计不适用或不可靠。不能据此诊断PMS、激素异常或用于避孕。'};
export const healthKnowledge:Knowledge[]=[
 {phase:'menstrual',physical:'有些人会有腹部不适或疲惫。',emotional:'感受因人而异，不应把所有情绪变化归因于周期。',advice:['按舒适程度活动或休息，记录疼痛与出血变化。',nutrition],evidence:'官方健康教育；并无人人适用的按阶段运动或饮食处方。',sourceIds:[2,3,5],...common},
 {phase:'follicular',physical:'出血结束后的身体感受各不相同。',emotional:'不能据日期断言精力或情绪必然改善。',advice:['按身体感受安排日常活动和规律睡眠。',nutrition],evidence:'一般健康建议；阶段专属效果缺少充分依据。',sourceIds:[2,5],...common},
 {phase:'ovulatory',physical:'日期推算不能确认实际排卵。',emotional:'不预设这段时间一定精力旺盛。',advice:['继续记录身体变化；不要把经验窗口用于可靠避孕。',nutrition],evidence:'周期时序存在差异；没有排卵测量，分界仅是经验估计。',sourceIds:[2,5],...common},
 ...(['luteal','premenstrual'] as const).map(phase=>({phase,physical:'有些人经前会疲惫、腹胀或乳房不适，并非人人经历。',emotional:'可能出现烦躁或情绪波动；激素变化与个体敏感性可能参与，但不是唯一原因。',advice:['可尝试规律散步或运动、充足睡眠，并记录睡眠与情绪。',nutrition],evidence:'NHS/RCOG支持运动、均衡饮食及症状日记；CBT可作为专业治疗选项。营养综述存在偏倚与异质性，高质量研究有限，不能推导通用补充剂处方。',sourceIds:[0,1,4],...common})),
 {phase:'uncertain',physical:'资料不足时，不能从日历判断身体或激素状态。',emotional:'情绪受睡眠、压力、疾病等多种因素影响。',advice:['先记录出血、疼痛、睡眠和情绪，逐渐了解自己的变化。',nutrition],evidence:'官方周期教育与一般健康建议；不作阶段或疾病诊断。',sourceIds:[0,2,3],...common}
];
export function knowledgeFor(phase:HealthPhase){return healthKnowledge.find(x=>x.phase===phase)!;}
export const supplementCaution='钙、镁、铁、维生素B6或D补充剂不是每个人都需要；研究结果及安全性不同，用药、缺乏或疾病情况需由医生或药师评估。不推荐自行按周期加量。“经期排毒”“激素平衡食谱”缺乏可靠依据。';
