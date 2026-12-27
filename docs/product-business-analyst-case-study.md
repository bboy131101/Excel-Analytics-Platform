# Sheet Sense | Product & business analyst case study

## Executive summary

Sheet Sense is a self-service decision-support platform for teams that receive product and business data in Excel workbooks. It supports an analyst workflow from defining a problem and validating inputs to calculating KPIs, diagnosing performance gaps, exploring possible drivers and communicating a decision to stakeholders. The platform combines a deterministic business analysis workspace with the existing charting and AI-assisted analytics features.

The case study uses **synthetic data** for a fictional subscription product. All numbers are illustrative and the proposals are hypotheses for testing.

## 1. Business problem and objective

The fictional product team receives monthly acquisition, conversion, revenue and cost reports from multiple channels. Spreadsheet analysis requires repeated manual calculations, and stakeholders need a consistent definition of success and a clear rationale for prioritizing improvement opportunities.

**Decision question:** Which acquisition or onboarding opportunity should the product and growth teams investigate next to improve visit-to-sign-up conversion, while monitoring paid conversion and margin?

**Illustrative business objective:** Achieve a 16% visit-to-sign-up conversion rate across the selected reporting scope. The metric is a demonstration target, not a real business commitment.

| Stakeholder | Need | Expected output |
| --- | --- | --- |
| Product manager | Understand where users leave the funnel and prioritize a test | Funnel drop-off, target gap and hypothesis |
| Growth marketing | Compare acquisition efficiency and performance drivers | Channel conversion and mapped margin |
| Business analyst | Define metrics and validate source data | Data dictionary, column mapping and quality checks |
| Leadership | Review progress and make a decision | KPI dashboard and downloadable brief |

## 2. Requirements and acceptance criteria

| ID | Requirement / user story | Acceptance criteria |
| --- | --- | --- |
| R1 | As an analyst, I want to map Excel fields to business concepts. | The workspace accepts sample, local and authenticated saved workbook data; missing mappings leave affected metrics unavailable. |
| R2 | As a product manager, I want to measure progress against a target. | Selecting a KPI and target produces an aggregate value, a signed gap and a target status; zero denominators and invalid inputs are handled. |
| R3 | As a growth analyst, I want to identify funnel and segment opportunities. | Period and segment filters recalculate metrics; a complete, consistent funnel shows stage rates and absolute drop-off; segment comparisons use weighted rates. |
| R4 | As a business analyst, I want to communicate confidence in the evidence. | The workspace shows matched-row coverage, flags missing or invalid mapped values and states relevant assumptions; invalid funnel stage ordering is surfaced. |
| R5 | As a stakeholder, I want to receive a concise decision brief. | The exported brief includes dataset scope, metric and target, segment comparison, opportunity, mapping and assumptions. |
| R6 | As a portfolio reviewer, I want to try the example independently. | `/business-analysis` opens the synthetic case study without registration, provides a downloadable sample workbook and performs calculations without AI credentials. |

## 3. Dataset and KPI dictionary

The demonstration data has 18 rows: January–June 2025 × Organic, Paid search and Referral. Each row is a fictional monthly acquisition-channel reporting unit. Revenue and cost values are in arbitrary consistent currency units (paid conversions × 80 for revenue). Visits, sign-ups, activation and paid conversions represent successive cohort stages.

| Field | Definition | Example / validation |
| --- | --- | --- |
| Month | Reporting month | `2025-01`, or an Excel date |
| Channel | Acquisition segment | `Organic`, `Paid search`, `Referral` |
| Visits | Entered the measured funnel | Non-negative whole count |
| Signups | Completed registration | Non-negative whole count, ≤ visits |
| Activated | Reached the defined first-value milestone | Non-negative whole count, ≤ sign-ups |
| Paid | Completed the defined paid conversion | Non-negative whole count, ≤ activated |
| Revenue | Revenue attributed to the reporting unit | Numeric, same currency across rows |
| Cost | Cost attributed to the reporting unit | Numeric, same currency and cost definition as revenue |

| KPI | Calculation | Decision use |
| --- | --- | --- |
| Revenue | Sum of revenue | Financial scale |
| Margin | (Sum of revenue − sum of mapped costs) ÷ sum of revenue × 100 | Financial efficiency in scope |
| Sign-up rate | Sum of sign-ups ÷ sum of visits × 100 | Acquisition effectiveness, primary target |
| Paid conversion | Sum of paid conversions ÷ sum of visits × 100 | Downstream conversion guardrail |
| Activation progression | Sum of completed activation ÷ sum of sign-ups × 100 | Identify opportunities in onboarding |
| Stage drop-off | Prior-stage total − next-stage total | Prioritize the location and volume of losses |

The numerator and denominator are taken from the same valid rows. Rates are calculated from summed counts. A full funnel uses only complete rows with stage ordering validated. Ratios with a zero denominator are unavailable. The dataset must use non-overlapping units and consistent cohort definitions. The row coverage indicator helps reviewers identify missing or invalid values before using a metric.

## 4. Findings from the synthetic case

| Metric | Result |
| --- | ---: |
| Visits | 146,550 |
| Sign-ups | 21,585 |
| Activated | 13,152 |
| Paid conversions | 4,501 |
| Revenue | 360,080 |
| Margin | 60.01% |
| Sign-up rate | 14.73% |
| Paid conversion | 3.07% |
| Sign-up rate target gap | −1.27 percentage points |

1. **The primary target is missed.** The aggregate sign-up rate is 14.73% versus the 16% example target. Sign-up conversion improved from 13.77% in January to 15.18% in June.
2. **Channel conversion differs.** Referral has the highest sign-up rate (24.50%) and mapped margin (76.63%). Paid search has the lowest sign-up rate (10.22%) and mapped margin (22.80%). Compare channel traffic intent, attribution and cohort definitions before inferring a cause.
3. **Acquisition is the largest absolute funnel loss.** Of 146,550 visits, 21,585 resulted in sign-ups. The visit-to-sign-up step lost 124,965 visits. The remaining stages also matter: 60.93% of sign-ups activated, and 34.22% of activated users converted to paid in the example.

## 5. Priority and validation plan

**Prioritized hypothesis:** Paid-search visitors may face an intent mismatch or friction before sign-up. Review campaign landing pages, traffic quality and registration events. If the evidence supports the hypothesis, test a simpler, channel-aligned sign-up proposition.

| Measure | Evaluation |
| --- | --- |
| Primary | Visit-to-sign-up rate; compare the test with a suitable control group |
| Guardrails | Paid conversion rate, mapped margin and traffic volume |
| Validation | Confirm event definitions, de-duplicate overlapping cohorts, verify tracking and choose the measurement window and required sample size before starting |
| Decision | Evaluate the result and guardrails, then decide whether to roll out, iterate or stop |

This is an experiment proposal. No production experiment or measured business impact is claimed.

## 6. Demonstration workflow and delivery evidence

1. Open the landing page and select **Explore analyst demo**.
2. Review the overall KPI cards and the 16% sign-up target.
3. Filter the period or acquisition channel and select a KPI. Observe how the target gap, trend and comparison update.
4. Review the funnel and the data quality panel, then export the decision brief.
5. Download the sample workbook. Sign in, upload it, open Business Analysis and confirm each mapped column. The dashboard can also work with other Excel files.

The calculator uses deterministic JavaScript aggregation and handles missing data, zero denominators, non-monotonic stages and date parsing. The automated regression checks run from `client/` with `node --test src/components/businessAnalysis/metrics.test.js`.

## 7. Portfolio positioning

This project can demonstrate the following skills in an interview:

- **Product analysis:** Success metrics and target definition; acquisition and conversion funnel analysis; segmentation; opportunity prioritization; experiment design and guardrails.
- **Business analysis:** Problem framing, stakeholder needs, functional requirements, acceptance criteria, metric dictionary, validation assumptions and decision communication.
- **Technical analytics:** Excel data preparation, weighted KPI aggregation, date/segment grouping, React dashboarding, and the existing Node/Express/MongoDB file workflow.

Suggested résumé bullet:

> Developed an Excel-based product and business analytics workspace that defines KPIs, calculates weighted funnel conversion and margin, compares channel performance, validates data quality, and exports stakeholder decision briefs using a reproducible synthetic SaaS growth case.
