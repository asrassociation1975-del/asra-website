import json
N=json.load(open('naicstates.json'))
KFF='https://www.kff.org/patient-consumer-protections/examining-short-term-limited-duration-health-plans-in-2026/'
NAMES={'AL':'Alabama','AK':'Alaska','AZ':'Arizona','AR':'Arkansas','CA':'California','CO':'Colorado','CT':'Connecticut','DE':'Delaware','DC':'District of Columbia','FL':'Florida','GA':'Georgia','HI':'Hawaii','ID':'Idaho','IL':'Illinois','IN':'Indiana','IA':'Iowa','KS':'Kansas','KY':'Kentucky','LA':'Louisiana','ME':'Maine','MD':'Maryland','MA':'Massachusetts','MI':'Michigan','MN':'Minnesota','MS':'Mississippi','MO':'Missouri','MT':'Montana','NE':'Nebraska','NV':'Nevada','NH':'New Hampshire','NJ':'New Jersey','NM':'New Mexico','NY':'New York','NC':'North Carolina','ND':'North Dakota','OH':'Ohio','OK':'Oklahoma','OR':'Oregon','PA':'Pennsylvania','RI':'Rhode Island','SC':'South Carolina','SD':'South Dakota','TN':'Tennessee','TX':'Texas','UT':'Utah','VT':'Vermont','VA':'Virginia','WA':'Washington','WV':'West Virginia','WI':'Wisconsin','WY':'Wyoming','AS':'American Samoa','GU':'Guam','MP':'Northern Mariana Islands','PR':'Puerto Rico','VI':'U.S. Virgin Islands'}
PROH=['CA','IL','MA','NJ','NY']; UNAV=['CO','CT','HI','ME','MN','NM','RI','VT','WA','DC']
stldi={}
for k in NAMES:
    if k in ('AS','GU','MP','PR','VI'): continue
    stldi[k]='prohibited' if k in PROH else ('unavailable' if k in UNAV else 'available')
assert sum(1 for v in stldi.values() if v=='available')==36
# items: d = date of the action (YYYY-MM-DD or YYYY-MM), k = adopted|proposed, sub = type label
I=[]
def it(**a): I.append(a)
it(id='fed-stldi-2024',d='2024-04-03',k='adopted',sub='Federal final rule',j='US',t=['stm','supp'],
 h='Short term medical limited to 4 months; fixed indemnity notice rules',
 s='The Departments of Labor, Health and Human Services and the Treasury defined short term, limited duration insurance as coverage of no more than 3 months, and no more than 4 months in total with renewals. The same rule changed the notice and other requirements for hospital and other fixed indemnity coverage to count as an excepted benefit.',
 src=[['Federal Register, April 3, 2024','https://www.federalregister.gov/documents/2024/04/03/2024-06551/short-term-limited-duration-insurance-and-independent-noncoordinated-excepted-benefits-coverage']])
it(id='court-fi-2024',d='2024-12-04',k='adopted',sub='Court decision',j='US',t=['supp','mkt'],
 h='Court vacates the federal fixed indemnity notice requirement',
 s='In ManhattanLife Insurance and Annuity Co. v. HHS, the U.S. District Court for the Eastern District of Texas vacated the 2024 notice requirement for hospital and other fixed indemnity insurance, which had been set to apply to group plan years beginning on or after January 1, 2025.',
 src=[['Groom Law Group summary','https://www.groom.com/resources/court-vacates-fixed-indemnity-regulations/'],['NFP summary','https://www.nfp.com/insights/texas-district-court-invalidates-fixed-indemnity-notice-requirement/']])
it(id='fed-stldi-2025',d='2025-08-07',k='adopted',sub='Federal enforcement statement',j='US',t=['stm'],
 h='Federal agencies stop prioritizing enforcement of the 4 month short term medical limit',
 s='The Departments said that until new rulemaking is issued and applicable, they do not intend to prioritize enforcement against coverage that fails the 2024 definition of short term, limited duration insurance. HHS encouraged states to take a similar approach. State law still applies.',
 src=[['U.S. Department of Labor statement','https://www.dol.gov/agencies/ebsa/laws-and-regulations/laws/affordable-care-act/for-employers-and-advisers/short-term-limited-duration-insurance/stldi-statement-08-07-2025'],['American Hospital Association summary','https://www.aha.org/news/headline/2025-08-08-federal-agencies-signal-shift-enforcement-short-term-health-insurance-rules']])
it(id='fed-stldi-prop',d='2026-05-30',k='proposed',sub='Federal proposed rule under review',j='US',t=['stm'],
 h='New federal short term medical rule sent to the White House for review',
 s='A proposed rule to amend the federal definition of short term, limited duration insurance (CMS-9881, RIN 0938-AV92) was received for White House regulatory review on May 30, 2026. The regulatory agenda describes it as increasing insurance options. KFF reported that as of November 2026 the proposed rule had not been published.',
 src=[['OIRA regulatory review record','https://www.reginfo.gov/public/do/eoDetails?rrid=1404663'],['Unified Agenda, RIN 1210-AC41','https://www.reginfo.gov/public/do/eAgendaViewRule?pubId=202510&RIN=1210-AC41'],['KFF, December 3, 2026',KFF]])
it(id='fed-ahp-2024',d='2024-04',k='adopted',sub='Federal final rule',j='US',t=['assoc'],
 h='Department of Labor rescinds the 2018 association health plan rule',
 s='The Department of Labor rescinded its 2018 rule that had broadened when a group or association of employers could sponsor a single association health plan. Its earlier guidance on bona fide employer groups or associations applies again.',
 src=[['Final rule, rescission (Federal Register public inspection)','https://public-inspection.federalregister.gov/2024-08985.pdf']])
it(id='fed-ahp-prop',d='2026-08-28',k='proposed',sub='Federal proposed rule under review',j='US',t=['assoc'],
 h='Department of Labor drafts a new rule to expand association health plans',
 s='The Department of Labor sent the White House a draft proposed rule that would set criteria for an employer group or association to act as an "employer" under ERISA and sponsor an association health plan. We found no Federal Register publication as of December 9, 2026.',
 src=[['Unified Agenda, RIN 1210-AC43','https://www.reginfo.gov/public/do/eAgendaViewRule?pubId=202510&RIN=1210-AC43'],['CNBC, August 28, 2026','https://www.cnbc.com/2026/08/28/trump-labor-department-proposal-association-health-insurance-plans.html']])
it(id='fed-ahp-bill',d='2025-04-01',k='proposed',sub='Federal bill',j='US',t=['assoc'],
 h='Association Health Plans Act of 2025 (H.R. 2528 and S. 1847)',
 s='Bills in the House and Senate would write association health plan rules directly into ERISA, letting small businesses and self employed people join larger association plans.',
 src=[['House Education and Workforce Committee, April 1, 2025','https://edworkforce.house.gov/news/documentsingle.aspx?DocumentID=412324'],['Senator Rand Paul, May 22, 2025','https://www.paul.senate.gov/265528-2']])
it(id='fed-fert-prop',d='2026-05-13',k='proposed',sub='Federal proposed rule',j='US',t=['supp'],
 h='Proposed new excepted benefit category for fertility benefits',
 s='The Departments proposed to make certain fertility benefits a new category of limited excepted benefits, outside the federal market reform rules. Comments closed July 13, 2026.',
 src=[['Federal Register, May 13, 2026','https://www.federalregister.gov/documents/2026/05/13/2026-09479/excepted-fertility-benefits']])
it(id='court-tcpa-2025',d='2025-01-24',k='adopted',sub='Court decision',j='US',t=['mkt'],
 h='Court strikes the FCC one to one consent rule for lead generators',
 s='In Insurance Marketing Coalition v. FCC, the Eleventh Circuit vacated the FCC rule that would have limited telemarketing consent to one seller at a time and to logically and topically related calls. The FCC later issued a final rule formally removing the one to one requirement. The general TCPA consent rules still apply.',
 src=[['Goodwin, January 2025','https://www.goodwinlaw.com/en/insights/publications/2025/01/alerts-otherindustries-eleventh-circuit-deals-fatal-blow'],['Goodwin, September 2025','https://www.goodwinlaw.com/en/insights/blogs/2025/09/the-fcc-issues-final-rule-formally-eliminating-the-one-to-one-consent-requirement']])
it(id='naic-171',d='2024-11-19',k='adopted',sub='NAIC model adopted',j='NAIC',t=['stm','supp'],
 h='NAIC revises Model #171 minimum standards for supplementary and short term plans',
 s='The NAIC revised its model regulation on minimum standards for supplementary health coverage such as accident only, specified disease and hospital indemnity, and added standards for short term, limited duration plans. A model applies in a state only once that state adopts it.',
 src=[['NAIC project history, Model #171','https://content.naic.org/sites/default/files/model-laws-project-history-171.pdf'],['NAIC short term plans topic page','https://content.naic.org/insurance-topics/short-term-limited-duration-health-plans']])
it(id='naic-880',d='2024',k='adopted',sub='NAIC model adopted',j='NAIC',t=['mkt'],
 h='NAIC adds health insurance lead generators to its Unfair Trade Practices model',
 s='The NAIC amended Model #880 to define health insurance lead generators and bring their marketing under the unfair trade practices rules. Alaska, Minnesota, Montana and Nebraska are shown as adopting the current version on the NAIC Summer 2026 state page.',
 src=[['NAIC project history, Model #880','https://content.naic.org/sites/default/files/model-laws-project-history-880.pdf'],['NAIC state page, Model #880 (Summer 2026)','https://content.naic.org/sites/default/files/model-law-state-page-880.pdf']])
it(id='naic-672',d='2026-11-17',k='proposed',sub='NAIC model in drafting',j='NAIC',t=['mkt'],
 h='NAIC privacy model rewrite extended into 2027',
 s='At its Fall 2026 National Meeting (November 14 to 17, Dallas), the NAIC extended work on its rewrite of the Privacy of Consumer Information model (#672) to the 2027 Fall National Meeting. The draft includes consumer access, correction and deletion rights, contract terms for vendors that receive personal information, and an opt in and opt out framework that could affect how licensees use consumer data in marketing.',
 src=[['Willkie Farr and Gallagher, NAIC Fall 2026 report','https://www.willkie.com/publications/2026/11/naic-report-2026-fall-national-meeting']])
it(id='naic-ai',d='2026-11-17',k='proposed',sub='NAIC tool pending final vote',j='NAIC',t=['mkt'],
 h='NAIC AI Risk Evaluation Supplement goes to final vote December 14',
 s='At the Fall 2026 National Meeting, the NAIC Innovation, Cybersecurity and Technology (H) Committee adopted an AI Risk Evaluation Supplement that regulators can use to review insurers’ use of AI, including in marketing, underwriting and claims. The Executive Committee is scheduled to consider it on December 14, 2026, with voluntary use expected in 2027.',
 src=[['Willkie Farr and Gallagher, NAIC Fall 2026 report','https://www.willkie.com/publications/2026/11/naic-report-2026-fall-national-meeting']])
it(id='wa-travel',d='2026-03-23',k='adopted',sub='State law',j='WA',t=['travel'],
 h='Washington enacts a travel insurance law based on the NAIC model',
 s='Washington enacted Substitute Senate Bill 6248 (chapter 165, Laws of 2026), creating a travel insurance chapter largely modeled on the NAIC Travel Insurance Model Act. The NAIC Summer 2026 state page does not yet show it.',
 src=[['Washington governor bill actions','https://governor.wa.gov/official-actions/bill-actions?page=4'],['Bill text, SSB 6248','https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Senate%20Bills/6248-S.pdf']])
it(id='wa-travel-rule',d='2026-08',k='proposed',sub='State rulemaking',j='WA',t=['travel'],
 h='Washington starts rulemaking to carry out its new travel insurance law',
 s='The Washington Office of the Insurance Commissioner opened rulemaking R 2026-05 to implement SSB 6248.',
 src=[['Washington State Register, WSR 26-17-069','https://lawfilesext.leg.wa.gov/Law/WSR/2026/17/26-17-069.htm']])
for st,bill,dt,url in [('NM','SB 168','2025-04','https://ustia.org/news/38-states-and-counting-new-mexico-adopts-travel-insurance-model-act/'),('HI','HB 97','2025-07','https://www.traveldailynews.com/associations/ustia-applauds-new-travel-insurance-law-in-hawaii/')]:
    it(id=st.lower()+'-travel',d=dt,k='adopted',sub='State law',j=st,t=['travel'],h=f'{NAMES[st]} adopts the Travel Insurance Model Act ({bill})',
       s=f'{NAMES[st]} enacted {bill}, its version of the NAIC and NCOIL Travel Insurance Model Act.',src=[['US Travel Insurance Association',url],['NAIC state page, Model #632','https://content.naic.org/sites/default/files/model-law-state-page-632.pdf']])
it(id='ak-travel',d='2026',k='adopted',sub='State law',j='AK',t=['travel'],h='Alaska adopts the Travel Insurance Model Act (CSHB 302)',
 s='The NAIC Summer 2026 state page lists Alaska SCS CSHB 302 (2026), Alaska Stat. § 21.42.800, as adoption of the current Travel Insurance Model Act.',src=[['NAIC state page, Model #632','https://content.naic.org/sites/default/files/model-law-state-page-632.pdf']])
it(id='ne-lead',d='2025-04-14',k='adopted',sub='State law',j='NE',t=['mkt'],h='Nebraska brings health insurance lead generators under its unfair trade practices law',
 s='LB 326 added health insurance lead generators to Nebraska’s Unfair Insurance Trade Practices Act, including the director’s power to examine them and issue cease and desist orders. LB 967 (approved April 7, 2026) amended the same definitions section again.',
 src=[['LB 326 as approved, April 14, 2025','https://www.nebraskalegislature.gov/FloorDocs/109/PDF/Slip/LB326.pdf'],['LB 967 as approved, April 7, 2026','https://nebraskalegislature.gov/FloorDocs/109/PDF/Slip/LB967.pdf']])
it(id='mt-lead',d='2026-01-01',k='adopted',sub='State law',j='MT',t=['mkt'],h='Montana lead generator rules take effect',
 s='Montana’s 2025 law (chapter 229) adds rules for health insurance lead generators and lead generating devices to its unfair trade practices chapter, effective January 1, 2026.',
 src=[['Mont. Code § 33-18-104','https://mca.legmt.gov/bills/mca/title_0330/chapter_0180/part_0010/section_0040/0330-0180-0010-0040.html']])
it(id='mi-stldi',d='2025',k='adopted',sub='State bulletin',j='MI',t=['stm','supp'],h='Michigan updates its guidance on short term medical and fixed indemnity',
 s='Michigan Bulletin 2025-22-INS replaces Bulletin 2024-23-INS. It reflects the vacated federal fixed indemnity notice and the federal enforcement pause on short term plans, and says Michigan law still applies.',
 src=[['Michigan DIFS Bulletin 2025-22-INS','https://www.michigan.gov/difs/-/media/Project/Websites/difs/Bulletins/2025/Bulletin_2025-22-INS.pdf?rev=0fc8d2ef98fd415f999bde7ba2dce274']])
it(id='nj-ahp',d='2026-05-11',k='proposed',sub='State bill',j='NJ',t=['assoc'],h='New Jersey bill would allow association health plans and MEWAs',
 s='S4143 would let a chamber of commerce, trade association or nonprofit business coalition in good standing for at least two years form an association health plan or other MEWA, and would provide a tax credit to members.',
 src=[['S4143 as introduced','https://pub.njleg.gov/Bills/2026/S4500/4143_I1.HTM']])
it(id='ny-sbhp',d='2026-04-08',k='proposed',sub='State bill',j='NY',t=['assoc'],h='New York "small business health plan act" bill',
 s='A10904 would let insurers offer small business owners and employees coverage exempt from certain requirements. It was referred to the Assembly Insurance Committee on April 8, 2026.',
 src=[['NY Senate bill page, A10904','https://www.nysenate.gov/legislation/bills/2025/A10904']])
it(id='ma-ahp',d='2025-01-09',k='proposed',sub='State bill',j='MA',t=['assoc'],h='Massachusetts bill to allow association health plans',
 s='S.910 would allow MEWAs and association health plans that meet federal law and listed requirements to operate in Massachusetts.',
 src=[['S.910 bill text','https://malegislature.gov/Bills/194/S910.pdf']])
it(id='ms-ahp',d='2026',k='proposed',sub='State bill',j='MS',t=['assoc'],h='Mississippi bill on self funded association plans',
 s='SB 2704 would let professional and trade associations in Mississippi buy coverage from self funded association plans regulated by another state or the federal government. The linked text is the version that passed the Senate; we did not confirm final enactment.',
 src=[['SB 2704 as passed the Senate','https://billstatus.ls.state.ms.us/documents/2026/html/SB/2700-2799/SB2704PS.htm']])
data={'updated':'2026-12-09','items':I,'stldi':stldi,'stldiSrc':KFF,'names':NAMES,'naic':N}
json.dump(data,open('/home/claude/asra-website/assets/data/regulatory.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(I),'items')
