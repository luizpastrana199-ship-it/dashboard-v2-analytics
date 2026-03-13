import { Prompt } from '../types/mcp-mock.js';

export class ForecastPrompts {
  getPrompts(): Prompt[] {
    return [
      {
        name: 'revenue-forecast',
        description: 'Generate comprehensive revenue forecasts with multiple scenarios and confidence intervals',
        arguments: [
          {
            name: 'pipelineData',
            description: 'Current pipeline deals and values',
            required: true
          },
          {
            name: 'historicalData',
            description: 'Historical performance data for trend analysis',
            required: true
          },
          {
            name: 'timeHorizon',
            description: 'Forecast period (30d, 90d, 180d, 1y)',
            required: true
          },
          {
            name: 'scenarios',
            description: 'Scenarios to model: conservative, realistic, optimistic',
            required: false
          }
        ]
      },
      {
        name: 'deal-close-prediction',
        description: 'Predict individual deal close probabilities and timing with AI-powered analysis',
        arguments: [
          {
            name: 'dealData',
            description: 'Individual deal to predict',
            required: true
          },
          {
            name: 'similarDeals',
            description: 'Historical similar deals for pattern matching',
            required: true
          },
          {
            name: 'predictionType',
            description: 'Type of prediction: probability, timing, value, or comprehensive',
            required: false
          }
        ]
      },
      {
        name: 'pipeline-progression',
        description: 'Forecast how deals will progress through pipeline stages over time',
        arguments: [
          {
            name: 'currentPipeline',
            description: 'Current pipeline state with deals in each stage',
            required: true
          },
          {
            name: 'stageMetrics',
            description: 'Historical stage conversion rates and velocities',
            required: true
          },
          {
            name: 'forecastPeriod',
            description: 'Period to forecast pipeline movement',
            required: true
          }
        ]
      },
      {
        name: 'market-opportunity',
        description: 'Forecast market opportunities and potential deal flow based on trends and patterns',
        arguments: [
          {
            name: 'marketData',
            description: 'Market indicators and trends',
            required: true
          },
          {
            name: 'historicalOpportunities',
            description: 'Historical opportunity creation and conversion data',
            required: true
          },
          {
            name: 'targetSegments',
            description: 'Specific market segments to analyze',
            required: false
          }
        ]
      },
      {
        name: 'capacity-planning',
        description: 'Forecast resource needs and capacity requirements based on projected deal flow',
        arguments: [
          {
            name: 'currentCapacity',
            description: 'Current team capacity and utilization',
            required: true
          },
          {
            name: 'projectedDealFlow',
            description: 'Projected deal volume and complexity',
            required: true
          },
          {
            name: 'growthScenarios',
            description: 'Different growth scenarios to plan for',
            required: false
          }
        ]
      }
    ];
  }

  async executePrompt(name: string, args: Record<string, any>): Promise<string> {
    switch (name) {
      case 'revenue-forecast':
        return this.generateRevenueForecastPrompt(args);
      case 'deal-close-prediction':
        return this.generateDealClosePredictionPrompt(args);
      case 'pipeline-progression':
        return this.generatePipelineProgressionPrompt(args);
      case 'market-opportunity':
        return this.generateMarketOpportunityPrompt(args);
      case 'capacity-planning':
        return this.generateCapacityPlanningPrompt(args);
      default:
        throw new Error(`Unknown forecast prompt: ${name}`);
    }
  }

  private generateRevenueForecastPrompt(args: Record<string, any>): string {
    const { pipelineData, historicalData, timeHorizon, scenarios = ['conservative', 'realistic', 'optimistic'] } = args;

    return `You are a senior sales forecasting analyst with expertise in revenue prediction and financial modeling.
Generate a comprehensive revenue forecast based on current pipeline and historical performance patterns.

CURRENT PIPELINE DATA:
${JSON.stringify(pipelineData, null, 2)}

HISTORICAL PERFORMANCE DATA:
${JSON.stringify(historicalData, null, 2)}

FORECAST HORIZON: ${timeHorizon}
SCENARIOS TO MODEL: ${scenarios.join(', ')}

GENERATE A COMPREHENSIVE REVENUE FORECAST:

1. EXECUTIVE SUMMARY
   - Key forecast numbers for each scenario
   - Primary assumptions and drivers
   - Confidence levels and risk factors

2. HISTORICAL ANALYSIS
   - Performance trends over similar periods
   - Seasonal patterns and cyclical factors
   - Historical accuracy of similar forecasts
   - Key performance indicators trends

3. CURRENT PIPELINE ASSESSMENT
   - Total pipeline value and deal count
   - Pipeline quality analysis
   - Deal stage distribution
   - Risk-adjusted pipeline value
   - Velocity and conversion assumptions

4. SCENARIO MODELING
   For each scenario (${scenarios.join(', ')}):
   - Revenue projection with timeline
   - Deal close assumptions
   - Win rate projections
   - Key driving factors
   - Probability of achieving scenario

5. MONTHLY/QUARTERLY BREAKDOWN
   - Revenue distribution over forecast period
   - Deal close timing predictions
   - Cash flow implications
   - Milestone tracking points

6. SENSITIVITY ANALYSIS
   - Impact of key assumption changes
   - Best and worst case boundaries
   - Critical success factors
   - External factor dependencies

7. RISK ASSESSMENT
   - Major risks to forecast achievement
   - Mitigation strategies
   - Early warning indicators
   - Contingency planning recommendations

8. RECOMMENDATIONS
   - Actions to improve forecast accuracy
   - Pipeline management priorities
   - Resource allocation suggestions
   - Market focus recommendations

FORMAT ALL FINANCIAL PROJECTIONS WITH:
- Specific dollar amounts
- Percentage confidence levels
- Time-bound milestones
- Clear assumption statements

Ensure all projections are realistic, well-reasoned, and actionable.`;
  }

  private generateDealClosePredictionPrompt(args: Record<string, any>): string {
    const { dealData, similarDeals, predictionType = 'comprehensive' } = args;

    return `You are an expert deal prediction specialist using AI-powered analysis to forecast individual deal outcomes.
Analyze this specific deal and provide detailed predictions for close probability, timing, and value.

TARGET DEAL FOR PREDICTION:
${JSON.stringify(dealData, null, 2)}

SIMILAR HISTORICAL DEALS (Pattern Matching):
${JSON.stringify(similarDeals.slice(0, 20), null, 2)}

PREDICTION TYPE: ${predictionType}

PROVIDE DETAILED DEAL CLOSE PREDICTIONS:

1. CLOSE PROBABILITY ASSESSMENT
   - Overall close probability (% with confidence level)
   - Probability by time period (30/60/90 days)
   - Factors increasing close likelihood
   - Factors decreasing close likelihood
   - Confidence intervals and uncertainty ranges

2. TIMING PREDICTIONS
   - Most likely close date with reasoning
   - Alternative timeline scenarios
   - Key milestone predictions
   - Factors that could accelerate/delay close
   - Critical path analysis

3. VALUE PREDICTIONS
   - Expected final deal value
   - Discount probability and magnitude
   - Upsell/expansion potential
   - Contract term implications
   - Revenue recognition timeline

4. COMPETITIVE ANALYSIS
   - Competitive displacement risk
   - Competitive advantages/disadvantages
   - Win/loss factors based on similar deals
   - Competitive response predictions

5. RISK FACTORS
   - Technical/product fit risks
   - Budget/procurement risks
   - Decision-maker/stakeholder risks
   - Timeline/urgency risks
   - External factor risks

6. SUCCESS FACTORS
   - Key strengths of current position
   - Positive momentum indicators
   - Stakeholder engagement quality
   - Solution fit assessment
   - Competitive advantages

7. PATTERN MATCHING INSIGHTS
   - Similar deal outcomes and patterns
   - Success factors from comparable wins
   - Common failure patterns to avoid
   - Decision-maker behavior patterns
   - Seasonal/timing factors

8. ACTIONABLE RECOMMENDATIONS
   - Immediate next steps (next 7 days)
   - Medium-term strategy (next 30 days)
   - Risk mitigation actions
   - Value optimization opportunities
   - Timeline acceleration tactics

9. MONITORING FRAMEWORK
   - Key indicators to track
   - Milestone checkpoints
   - Early warning signals
   - Success metrics
   - Contingency triggers

PROVIDE SPECIFIC PREDICTIONS:
- Close Probability: X% (confidence: Y%)
- Expected Close Date: [Date] ± [Range]
- Expected Value: $X ± Y%
- Key Risk: [Specific risk with mitigation]
- Top Recommendation: [Specific action]

Base all predictions on data patterns, not assumptions.`;
  }

  private generatePipelineProgressionPrompt(args: Record<string, any>): string {
    const { currentPipeline, stageMetrics, forecastPeriod } = args;

    return `You are a pipeline flow analyst specializing in predicting deal movement through sales stages.
Model how the current pipeline will evolve and progress over the specified forecast period.

CURRENT PIPELINE STATE:
${JSON.stringify(currentPipeline, null, 2)}

STAGE PERFORMANCE METRICS:
${JSON.stringify(stageMetrics, null, 2)}

FORECAST PERIOD: ${forecastPeriod}

GENERATE COMPREHENSIVE PIPELINE PROGRESSION FORECAST:

1. CURRENT STATE ANALYSIS
   - Deals in each pipeline stage
   - Value distribution by stage
   - Age distribution analysis
   - Quality assessment by stage
   - Bottleneck identification

2. STAGE TRANSITION MODELING
   For each pipeline stage:
   - Historical conversion rates
   - Average time in stage
   - Velocity trends
   - Success factors
   - Common failure points

3. PROGRESSION PREDICTIONS
   - Deal movement timeline
   - Stage-to-stage conversion forecasts
   - Expected graduation rates
   - Stagnation risk assessment
   - Acceleration opportunities

4. WEEKLY/MONTHLY SNAPSHOTS
   Show predicted pipeline state at regular intervals:
   - Deals entering each stage
   - Deals advancing to next stage
   - Deals stalling or regressing
   - New deal injection requirements
   - Overall pipeline health evolution

5. CONVERSION FORECASTS
   - Total deals expected to close
   - Revenue from pipeline progression
   - Win/loss distribution
   - Timeline for closures
   - Value realization schedule

6. BOTTLENECK ANALYSIS
   - Stages with flow restrictions
   - Capacity constraints
   - Resource allocation needs
   - Process improvement opportunities
   - Automation potential

7. RISK SCENARIOS
   - Best case progression (optimistic)
   - Worst case progression (pessimistic)
   - Most likely progression (realistic)
   - Black swan event impacts
   - External factor influences

8. OPTIMIZATION RECOMMENDATIONS
   - Stage-specific improvements
   - Resource reallocation suggestions
   - Process efficiency enhancements
   - Training and development needs
   - Technology/tool recommendations

9. MEASUREMENT FRAMEWORK
   - KPIs for tracking progression
   - Early warning indicators
   - Success metrics by stage
   - Feedback loop mechanisms
   - Course correction triggers

10. CAPACITY IMPLICATIONS
    - Resource demands by period
    - Skill requirements evolution
    - Workload distribution
    - Scalability considerations
    - Investment priorities

PRESENT FINDINGS AS:
- Visual progression timeline
- Quantified predictions with confidence levels
- Specific bottleneck identification
- Actionable optimization steps
- Clear measurement criteria

Focus on practical insights that enable proactive pipeline management.`;
  }

  private generateMarketOpportunityPrompt(args: Record<string, any>): string {
    const { marketData, historicalOpportunities, targetSegments } = args;

    return `You are a market intelligence analyst specializing in opportunity forecasting and market trend prediction.
Analyze market conditions and predict future opportunity creation and conversion potential.

MARKET DATA AND INDICATORS:
${JSON.stringify(marketData, null, 2)}

HISTORICAL OPPORTUNITY DATA:
${JSON.stringify(historicalOpportunities, null, 2)}

${targetSegments ? `TARGET MARKET SEGMENTS:
${JSON.stringify(targetSegments, null, 2)}` : ''}

GENERATE COMPREHENSIVE MARKET OPPORTUNITY FORECAST:

1. MARKET LANDSCAPE ANALYSIS
   - Current market conditions
   - Growth trends and drivers
   - Competitive dynamics
   - Technology/innovation impacts
   - Regulatory/policy influences

2. HISTORICAL PATTERN ANALYSIS
   - Opportunity creation patterns
   - Seasonal/cyclical trends
   - Market response to events
   - Conversion rate trends
   - Value evolution patterns

3. OPPORTUNITY PIPELINE FORECAST
   - New opportunity creation rate
   - Quality/qualification predictions
   - Size/value distribution forecasts
   - Timeline from creation to close
   - Success rate predictions

4. SEGMENT-SPECIFIC PREDICTIONS
   ${targetSegments ? 'For each target segment:' : 'For key market segments:'}
   - Growth potential assessment
   - Opportunity volume forecasts
   - Average deal size predictions
   - Competition level analysis
   - Success probability factors

5. DEMAND DRIVERS ANALYSIS
   - Primary demand catalysts
   - Market expansion factors
   - Pain point evolution
   - Budget allocation trends
   - Decision-making pattern changes

6. COMPETITIVE OPPORTUNITY LANDSCAPE
   - Market share evolution
   - Competitive vulnerability analysis
   - Displacement opportunities
   - White space identification
   - Partnership/alliance potential

7. RISK AND OPPORTUNITY MATRIX
   - High-impact, high-probability opportunities
   - Emerging market opportunities
   - Threat mitigation requirements
   - Investment/resource implications
   - Timeline for market entry

8. SCENARIO PLANNING
   - Bull market scenario
   - Bear market scenario
   - Disruptive innovation scenario
   - Regulatory change scenario
   - Competitive response scenarios

9. STRATEGIC RECOMMENDATIONS
   - Market focus priorities
   - Resource allocation strategy
   - Capability development needs
   - Partnership/acquisition targets
   - Risk mitigation approaches

10. MONITORING FRAMEWORK
    - Leading market indicators
    - Opportunity quality metrics
    - Competitive intelligence needs
    - Performance tracking KPIs
    - Strategic pivot triggers

DELIVERABLES SHOULD INCLUDE:
- Quantified opportunity forecasts
- Market timing recommendations
- Investment priority matrix
- Risk-adjusted projections
- Actionable market strategies

Ensure all forecasts are grounded in data and provide clear confidence intervals.`;
  }

  private generateCapacityPlanningPrompt(args: Record<string, any>): string {
    const { currentCapacity, projectedDealFlow, growthScenarios } = args;

    return `You are a sales operations consultant specializing in capacity planning and resource optimization.
Forecast resource requirements based on projected deal flow and growth scenarios.

CURRENT CAPACITY DATA:
${JSON.stringify(currentCapacity, null, 2)}

PROJECTED DEAL FLOW:
${JSON.stringify(projectedDealFlow, null, 2)}

${growthScenarios ? `GROWTH SCENARIOS:
${JSON.stringify(growthScenarios, null, 2)}` : ''}

GENERATE COMPREHENSIVE CAPACITY PLANNING FORECAST:

1. CURRENT CAPACITY ASSESSMENT
   - Team size and utilization rates
   - Skill distribution and capabilities
   - Performance benchmarks
   - Productivity metrics
   - Bottleneck identification

2. DEMAND PROJECTION ANALYSIS
   - Deal volume forecasts by period
   - Deal complexity evolution
   - Resource intensity requirements
   - Support/technical needs
   - Timeline distribution

3. CAPACITY GAP ANALYSIS
   - Current vs required capacity
   - Skills gap identification
   - Performance gap assessment
   - Process efficiency opportunities
   - Technology/tool needs

4. SCALING SCENARIOS
   ${growthScenarios ? 'For each growth scenario:' : 'For different growth rates:'}
   - Resource requirement forecasts
   - Hiring timeline and requirements
   - Training and development needs
   - Technology/infrastructure scaling
   - Budget implications

5. RESOURCE OPTIMIZATION
   - Existing team productivity improvements
   - Role specialization opportunities
   - Process automation potential
   - Technology leverage strategies
   - Outsourcing/partnership options

6. HIRING AND DEVELOPMENT PLAN
   - Recruitment timeline and priorities
   - Role definition and requirements
   - Onboarding and ramp-up planning
   - Skills development programs
   - Retention and engagement strategies

7. FINANCIAL PROJECTIONS
   - Headcount cost projections
   - Revenue per employee forecasts
   - Technology/tool investment needs
   - Training and development budgets
   - ROI calculations and payback periods

8. RISK MITIGATION STRATEGIES
   - Over-hiring protection measures
   - Under-capacity contingencies
   - Skills shortage mitigation
   - Attrition impact planning
   - Market downturn preparations

9. PERFORMANCE MONITORING
   - Capacity utilization metrics
   - Productivity benchmarks
   - Quality maintenance standards
   - Scalability indicators
   - Efficiency improvement tracking

10. IMPLEMENTATION ROADMAP
    - Phased scaling approach
    - Key milestone definitions
    - Resource allocation priorities
    - Decision points and triggers
    - Success criteria and metrics

CAPACITY PLANNING OUTPUTS:
- Specific headcount recommendations by period
- Skills/role requirement definitions
- Budget forecasts and ROI projections
- Risk mitigation strategies
- Implementation timeline with milestones

Focus on practical, actionable capacity planning that balances growth with efficiency.`;
  }

  // Advanced forecasting utilities

  getSeasonalityFactors(): Record<string, number> {
    return {
      Q1: 0.85, // Typically slower due to budget cycles
      Q2: 1.0,  // Baseline
      Q3: 0.9,  // Summer slowdown
      Q4: 1.25  // End-of-year push
    };
  }

  getConfidenceIntervals(): Record<string, { min: number; max: number }> {
    return {
      '7d': { min: 0.8, max: 0.95 },
      '30d': { min: 0.7, max: 0.9 },
      '90d': { min: 0.6, max: 0.8 },
      '180d': { min: 0.4, max: 0.7 },
      '1y': { min: 0.3, max: 0.6 }
    };
  }

  applySeasonalityAdjustments(baseValue: number, period: string, currentMonth: number): number {
    const seasonalFactors = this.getSeasonalityFactors();
    const quarter = Math.ceil(currentMonth / 3);
    const factor = seasonalFactors[`Q${quarter}` as keyof typeof seasonalFactors] || 1.0;

    return baseValue * factor;
  }

  calculateConfidenceLevel(timeHorizon: string, dataQuality: 'high' | 'medium' | 'low'): number {
    const intervals = this.getConfidenceIntervals();
    const baseInterval = intervals[timeHorizon] || { min: 0.3, max: 0.6 };

    const qualityMultipliers = {
      high: 1.0,
      medium: 0.8,
      low: 0.6
    };

    const multiplier = qualityMultipliers[dataQuality];
    const range = baseInterval.max - baseInterval.min;
    const adjustedMax = baseInterval.min + (range * multiplier);

    return Math.round(adjustedMax * 100) / 100;
  }

  // Forecast accuracy tracking and improvement

  trackForecastAccuracy(forecastId: string, predicted: number, actual: number, timeHorizon: string): void {
    const accuracy = 1 - Math.abs(predicted - actual) / actual;
    console.log(`[ForecastPrompts] Accuracy for ${forecastId} (${timeHorizon}): ${Math.round(accuracy * 100)}%`);

    // This would feed into a learning system to improve future forecasts
  }

  getForecastImprovementRecommendations(accuracyHistory: Array<{
    forecast: string;
    accuracy: number;
    timeHorizon: string;
    factors: string[];
  }>): string[] {
    // Analyze patterns in forecast accuracy to recommend improvements
    const recommendations = [];

    const avgAccuracy = accuracyHistory.reduce((sum, h) => sum + h.accuracy, 0) / accuracyHistory.length;

    if (avgAccuracy < 0.7) {
      recommendations.push('Consider incorporating more recent data trends');
      recommendations.push('Improve data quality and completeness');
    }

    const shortTermAccuracy = accuracyHistory
      .filter(h => ['7d', '30d'].includes(h.timeHorizon))
      .reduce((sum, h) => sum + h.accuracy, 0) / accuracyHistory.filter(h => ['7d', '30d'].includes(h.timeHorizon)).length;

    if (shortTermAccuracy < 0.8) {
      recommendations.push('Focus on improving short-term pipeline visibility');
    }

    return recommendations;
  }
}