import { Prompt } from '../types/mcp-mock.js';

export class AnalysisPrompts {
  getPrompts(): Prompt[] {
    return [
      {
        name: 'deal-analysis',
        description: 'Comprehensive AI analysis of individual deals for probability assessment and risk evaluation',
        arguments: [
          {
            name: 'dealData',
            description: 'Complete deal object with all metadata',
            required: true
          },
          {
            name: 'historicalContext',
            description: 'Similar historical deals for pattern matching',
            required: false
          },
          {
            name: 'analysisType',
            description: 'Type of analysis: probability, risk, opportunity, or comprehensive',
            required: false
          }
        ]
      },
      {
        name: 'pipeline-health',
        description: 'AI-powered pipeline health assessment with bottleneck identification and improvement recommendations',
        arguments: [
          {
            name: 'pipelineData',
            description: 'Pipeline configuration and current state',
            required: true
          },
          {
            name: 'dealsData',
            description: 'All deals currently in the pipeline',
            required: true
          },
          {
            name: 'stagesData',
            description: 'Pipeline stages with conversion probabilities',
            required: false
          },
          {
            name: 'timeframe',
            description: 'Analysis timeframe (30d, 90d, etc.)',
            required: false
          }
        ]
      },
      {
        name: 'performance-gap-analysis',
        description: 'Identify performance gaps and improvement opportunities at individual, team, or organizational level',
        arguments: [
          {
            name: 'performanceData',
            description: 'Current performance metrics and data',
            required: true
          },
          {
            name: 'benchmarkData',
            description: 'Benchmark or target performance data',
            required: false
          },
          {
            name: 'scope',
            description: 'Analysis scope: individual, team, pipeline, or overall',
            required: true
          },
          {
            name: 'focusAreas',
            description: 'Specific areas to focus analysis on',
            required: false
          }
        ]
      },
      {
        name: 'competitive-analysis',
        description: 'AI analysis of competitive positioning and win/loss factors',
        arguments: [
          {
            name: 'dealsData',
            description: 'Won and lost deals with competitive information',
            required: true
          },
          {
            name: 'competitorData',
            description: 'Known competitor information and positioning',
            required: false
          },
          {
            name: 'analysisDepth',
            description: 'Analysis depth: surface, detailed, or comprehensive',
            required: false
          }
        ]
      },
      {
        name: 'trend-prediction',
        description: 'Predict future trends based on historical patterns and current market indicators',
        arguments: [
          {
            name: 'historicalData',
            description: 'Historical performance data across multiple time periods',
            required: true
          },
          {
            name: 'marketFactors',
            description: 'External market factors and indicators',
            required: false
          },
          {
            name: 'predictionHorizon',
            description: 'How far into the future to predict (30d, 90d, 1y)',
            required: true
          }
        ]
      }
    ];
  }

  async executePrompt(name: string, args: Record<string, any>): Promise<string> {
    switch (name) {
      case 'deal-analysis':
        return this.generateDealAnalysisPrompt(args);
      case 'pipeline-health':
        return this.generatePipelineHealthPrompt(args);
      case 'performance-gap-analysis':
        return this.generatePerformanceGapPrompt(args);
      case 'competitive-analysis':
        return this.generateCompetitiveAnalysisPrompt(args);
      case 'trend-prediction':
        return this.generateTrendPredictionPrompt(args);
      default:
        throw new Error(`Unknown prompt: ${name}`);
    }
  }

  private generateDealAnalysisPrompt(args: Record<string, any>): string {
    const { dealData, historicalContext, analysisType = 'comprehensive' } = args;

    const basePrompt = `You are an expert sales analyst with deep expertise in deal assessment and risk evaluation.
Analyze this deal comprehensively and provide actionable insights.

DEAL TO ANALYZE:
${JSON.stringify(dealData, null, 2)}`;

    const contextSection = historicalContext ? `

HISTORICAL CONTEXT (Similar Deals):
${JSON.stringify(historicalContext.slice(0, 10), null, 2)}` : '';

    const analysisInstructions = this.getAnalysisInstructions(analysisType);

    return `${basePrompt}${contextSection}

${analysisInstructions}

FORMAT YOUR RESPONSE AS:
1. EXECUTIVE SUMMARY (2-3 sentences)
2. PROBABILITY ASSESSMENT (% and confidence level)
3. KEY RISK FACTORS (prioritized list)
4. SUCCESS FACTORS (what's working well)
5. RECOMMENDED ACTIONS (specific, actionable steps)
6. TIMELINE PREDICTION (expected close date and key milestones)
7. COMPETITIVE CONSIDERATIONS (if applicable)

Be specific, actionable, and focus on insights that will help close this deal successfully.`;
  }

  private generatePipelineHealthPrompt(args: Record<string, any>): string {
    const { pipelineData, dealsData, stagesData, timeframe = '30d' } = args;

    return `You are a sales operations expert specializing in pipeline optimization and bottleneck identification.
Analyze this pipeline's health and provide strategic recommendations for improvement.

PIPELINE CONFIGURATION:
${JSON.stringify(pipelineData, null, 2)}

CURRENT DEALS IN PIPELINE:
${JSON.stringify(dealsData.slice(0, 50), null, 2)}

${stagesData ? `STAGE CONFIGURATION:
${JSON.stringify(stagesData, null, 2)}` : ''}

ANALYSIS TIMEFRAME: ${timeframe}

PROVIDE A COMPREHENSIVE PIPELINE HEALTH ASSESSMENT:

1. OVERALL HEALTH SCORE (1-10 with justification)
2. PIPELINE VELOCITY ANALYSIS
   - Average deal age per stage
   - Bottleneck identification
   - Conversion rates by stage
3. DEAL QUALITY ASSESSMENT
   - Value distribution analysis
   - Risk assessment of major deals
   - Probability accuracy review
4. STAGE-SPECIFIC INSIGHTS
   - Stage performance analysis
   - Conversion optimization opportunities
   - Resource allocation recommendations
5. PREDICTIVE INSIGHTS
   - Expected pipeline outcomes
   - Revenue forecasting
   - Risk mitigation priorities
6. ACTIONABLE RECOMMENDATIONS
   - Immediate actions (next 7 days)
   - Short-term improvements (next 30 days)
   - Strategic initiatives (next 90 days)

Focus on quantifiable improvements and specific process optimizations.`;
  }

  private generatePerformanceGapPrompt(args: Record<string, any>): string {
    const { performanceData, benchmarkData, scope, focusAreas } = args;

    const benchmarkSection = benchmarkData ? `
BENCHMARK/TARGET DATA:
${JSON.stringify(benchmarkData, null, 2)}` : '';

    const focusSection = focusAreas ? `
FOCUS AREAS: ${focusAreas.join(', ')}` : '';

    return `You are a sales performance consultant specializing in gap analysis and performance optimization.
Identify performance gaps and create targeted improvement strategies.

CURRENT PERFORMANCE DATA:
${JSON.stringify(performanceData, null, 2)}${benchmarkSection}

ANALYSIS SCOPE: ${scope}${focusSection}

CONDUCT A THOROUGH PERFORMANCE GAP ANALYSIS:

1. PERFORMANCE BASELINE
   - Current performance metrics
   - Historical trends
   - Comparative positioning

2. GAP IDENTIFICATION
   - Primary performance gaps
   - Secondary improvement opportunities
   - Root cause analysis

3. IMPACT ASSESSMENT
   - Revenue impact of gaps
   - Opportunity cost analysis
   - Priority ranking

4. CAPABILITY ANALYSIS
   - Skills gaps
   - Process inefficiencies
   - Resource constraints
   - Technology limitations

5. IMPROVEMENT ROADMAP
   - Quick wins (0-30 days)
   - Medium-term initiatives (30-90 days)
   - Long-term strategic changes (90+ days)

6. SUCCESS METRICS
   - KPIs to track improvement
   - Milestone definitions
   - ROI projections

7. IMPLEMENTATION STRATEGY
   - Resource requirements
   - Training needs
   - Change management considerations

Prioritize recommendations by impact and feasibility.`;
  }

  private generateCompetitiveAnalysisPrompt(args: Record<string, any>): string {
    const { dealsData, competitorData, analysisDepth = 'detailed' } = args;

    const competitorSection = competitorData ? `
COMPETITOR INTELLIGENCE:
${JSON.stringify(competitorData, null, 2)}` : '';

    return `You are a competitive intelligence analyst with expertise in sales strategy and win/loss analysis.
Analyze competitive dynamics and develop winning strategies.

DEALS DATA (Won/Lost):
${JSON.stringify(dealsData.slice(0, 30), null, 2)}${competitorSection}

ANALYSIS DEPTH: ${analysisDepth}

PROVIDE A COMPREHENSIVE COMPETITIVE ANALYSIS:

1. WIN/LOSS PATTERNS
   - Win rate analysis by competitor
   - Deal characteristics of wins vs losses
   - Value and timing patterns

2. COMPETITIVE POSITIONING
   - Strengths vs key competitors
   - Differentiation opportunities
   - Market positioning gaps

3. BATTLE CARDS INSIGHTS
   - Competitor weaknesses to exploit
   - Common objections and responses
   - Pricing and positioning strategies

4. DEAL-SPECIFIC STRATEGIES
   - Competitive displacement tactics
   - Defensive strategies for existing deals
   - Proactive competitive moves

5. MARKET INTELLIGENCE
   - Competitor trends and changes
   - Market share implications
   - Emerging threats and opportunities

6. ACTION RECOMMENDATIONS
   - Sales messaging adjustments
   - Product positioning changes
   - Competitive response strategies
   - Training and enablement needs

7. SUCCESS METRICS
   - KPIs for competitive performance
   - Win rate improvement targets
   - Market share goals

Focus on actionable intelligence that directly impacts deal outcomes.`;
  }

  private generateTrendPredictionPrompt(args: Record<string, any>): string {
    const { historicalData, marketFactors, predictionHorizon } = args;

    const marketSection = marketFactors ? `
MARKET FACTORS:
${JSON.stringify(marketFactors, null, 2)}` : '';

    return `You are a sales forecasting expert with expertise in trend analysis and predictive modeling.
Analyze historical patterns and predict future performance trends.

HISTORICAL PERFORMANCE DATA:
${JSON.stringify(historicalData, null, 2)}${marketSection}

PREDICTION HORIZON: ${predictionHorizon}

PROVIDE COMPREHENSIVE TREND PREDICTIONS:

1. HISTORICAL TREND ANALYSIS
   - Performance trajectory analysis
   - Seasonal patterns identification
   - Cyclical trend recognition
   - Growth rate calculations

2. PATTERN RECOGNITION
   - Recurring patterns in data
   - Anomaly identification
   - Correlation analysis
   - Leading indicators

3. PREDICTIVE MODELING
   - Trend extrapolation
   - Scenario modeling (best/worst/likely)
   - Confidence intervals
   - Risk assessment

4. MARKET FACTOR IMPACT
   - External influence analysis
   - Economic factor correlations
   - Industry trend implications
   - Competitive landscape effects

5. FORECAST OUTPUTS
   - Revenue predictions
   - Deal volume forecasts
   - Win rate projections
   - Pipeline health predictions

6. RISK FACTORS
   - Prediction accuracy limitations
   - Uncertainty factors
   - Black swan event potential
   - Mitigation strategies

7. STRATEGIC IMPLICATIONS
   - Resource planning recommendations
   - Investment priorities
   - Market focus adjustments
   - Capability development needs

8. MONITORING FRAMEWORK
   - Leading indicators to track
   - Trigger points for plan adjustment
   - Feedback loop mechanisms

Provide confidence levels for all predictions and clearly state assumptions.`;
  }

  private getAnalysisInstructions(analysisType: string): string {
    switch (analysisType) {
      case 'probability':
        return `Focus your analysis primarily on:
- Close probability assessment with confidence levels
- Factors that increase/decrease close likelihood
- Probability-based recommendations`;

      case 'risk':
        return `Focus your analysis primarily on:
- Risk factors that could cause deal loss
- Risk mitigation strategies
- Early warning signals to monitor`;

      case 'opportunity':
        return `Focus your analysis primarily on:
- Upsell and expansion opportunities
- Deal acceleration possibilities
- Value optimization potential`;

      case 'comprehensive':
      default:
        return `Provide a comprehensive analysis covering:
- Probability and risk assessment
- Opportunity identification
- Strategic recommendations
- Implementation guidance`;
    }
  }

  // Utility methods for prompt customization

  getPromptTemplates(): Record<string, string> {
    return {
      dealSummary: "Deal: {{title}} | Value: ${{value}} | Stage: {{stage}} | Age: {{age}} days",
      pipelineSummary: "Pipeline: {{name}} | Deals: {{count}} | Value: ${{totalValue}} | Conversion: {{conversionRate}}%",
      performanceMetric: "{{metric}}: {{current}} ({{trend}} {{change}}% vs {{period}})",
      recommendation: "RECOMMENDATION: {{title}}\nImpact: {{impact}} | Effort: {{effort}} | Timeline: {{timeline}}\n{{description}}",
      riskFactor: "RISK: {{factor}} ({{severity}})\n{{description}}\nMitigation: {{mitigation}}"
    };
  }

  formatPromptWithTemplates(template: string, data: Record<string, any>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return data[key] !== undefined ? String(data[key]) : match;
    });
  }

  // Advanced prompt chaining for complex analysis

  async executeChainedAnalysis(prompts: Array<{
    name: string;
    args: Record<string, any>;
    dependsOn?: string[];
  }>): Promise<Record<string, string>> {
    const results: Record<string, string> = {};

    // Simple sequential execution (could be enhanced with proper dependency resolution)
    for (const prompt of prompts) {
      // Inject results from dependencies if specified
      if (prompt.dependsOn) {
        for (const dep of prompt.dependsOn) {
          if (results[dep]) {
            prompt.args[`${dep}_result`] = results[dep];
          }
        }
      }

      results[prompt.name] = await this.executePrompt(prompt.name, prompt.args);
    }

    return results;
  }

  // Prompt optimization and A/B testing framework

  getPromptVariants(baseName: string): string[] {
    const variants: Record<string, string[]> = {
      'deal-analysis': [
        'detailed-analysis',
        'quick-assessment',
        'risk-focused',
        'opportunity-focused'
      ],
      'pipeline-health': [
        'velocity-focused',
        'bottleneck-focused',
        'revenue-focused',
        'comprehensive'
      ]
    };

    return variants[baseName] || [baseName];
  }

  trackPromptPerformance(promptName: string, variant: string, executionTime: number, quality: number): void {
    // This would implement performance tracking for prompt optimization
    console.log(`[AnalysisPrompts] Performance: ${promptName}:${variant} - ${executionTime}ms - Quality: ${quality}/10`);
  }
}