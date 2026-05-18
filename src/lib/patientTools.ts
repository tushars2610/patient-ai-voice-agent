// lib/patientTools.ts
// Functions that extract specific data from the patient JSON

export interface PatientData {
  _meta?: Record<string, unknown>;
  identity?: {
    first_name?: string;
    last_name?: string;
    age_years?: number;
    gender?: string;
    anthropometry?: {
      height_cm?: number;
      weight_kg?: number;
      bmi?: number;
      bmi_category?: string;
    };
  };
  clinical_context?: {
    primary_goal?: string;
    diagnoses?: string[];
    is_diabetic?: boolean;
    exercise_frequency?: string;
    diet_type?: string[];
    allergies_and_restrictions?: string[];
  };
  cgm?: {
    rolling_30_day?: Record<string, unknown>;
    rolling_7_day?: Record<string, unknown>;
    trend?: string;
    recent_significant_events?: Array<Record<string, unknown>>;
    control_classification?: string;
    active_sensor?: Record<string, unknown>;
  };
  glucometer?: {
    averages_mgdl?: { last_7_days?: number; last_14_days?: number; last_30_days?: number };
    slot_averages_30_day_mgdl?: Record<string, number>;
    last_reading?: Record<string, unknown>;
    max_today?: Record<string, unknown>;
    diabetes_target_range?: string;
  };
  nutrition?: {
    last_10_meals?: Array<Record<string, unknown>>;
    rolling_7_day_averages_per_day?: Record<string, unknown>;
    rolling_30_day_summary?: Record<string, unknown>;
    flagged_foods?: Array<Record<string, unknown>>;
    frequent_foods?: Array<Record<string, unknown>>;
  };
  physical_activity?: {
    last_10_activities?: Array<Record<string, unknown>>;
    weekly_summary?: Record<string, unknown>;
    healthkit_30_day?: Record<string, unknown>;
  };
  medications?: {
    active?: Array<Record<string, unknown>>;
    adherence_30_day?: Record<string, unknown>;
    trend?: string;
  };
  symptoms?: {
    most_common?: Array<Record<string, unknown>>;
    latest_log?: Record<string, unknown>;
    logs_in_last_30_days?: number;
    average_severity_30_day?: number;
  };
  blood_pressure?: {
    last_reading?: Record<string, unknown>;
    averages?: Record<string, unknown>;
    category?: string;
    trend?: string;
  };
  lab_reports?: {
    latest_report?: Record<string, unknown>;
    organ_panels?: Record<string, unknown>;
    recent_abnormal_findings?: Array<Record<string, unknown>>;
  };
  scale_parameters?: {
    latest?: Record<string, unknown>;
    trend_30_day?: Record<string, unknown>;
  };
  face_scan?: {
    latest_scan?: Record<string, unknown>;
    rolling_14_day?: Record<string, unknown>;
    risk_indicators?: Record<string, unknown>;
  };
  derived_health_signals?: {
    diabetes_control?: string;
    cardiovascular_risk?: string;
    metabolic_health_score?: number;
    lifestyle_quality_score?: number;
    key_concerns?: string[];
    recent_wins?: string[];
    behavioral_flags?: string[];
  };
  narrative_summary?: {
    short_summary?: string;
    detailed_summary?: string;
  };
  care_team?: Record<string, unknown>;
  [key: string]: unknown;
}

// All tool definitions for Gemini function calling
export const patientToolDefinitions = [
  {
    name: "get_glucose_report",
    description: "Get the patient's glucose data including CGM readings, glucometer averages, and glycemic trends for a specified time period. Use for questions about blood sugar, glucose levels, HbA1c context, TIR (Time in Range), glucose spikes, or hypoglycemic events.",
    parameters: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["7_day", "14_day", "30_day", "today", "all"],
          description: "The time period for the glucose report"
        }
      },
      required: ["period"]
    }
  },
  {
    name: "get_nutrition_data",
    description: "Get the patient's nutrition/meal data including recent meals, caloric intake, macronutrients, glycemic load, food scores, and flagged foods. Use for questions about diet, food, meals, eating habits, calorie intake, or nutritional patterns.",
    parameters: {
      type: "object",
      properties: {
        include_meals: {
          type: "boolean",
          description: "Whether to include last 10 individual meals"
        }
      },
      required: []
    }
  },
  {
    name: "get_activity_data",
    description: "Get the patient's physical activity data including recent workouts, step counts, weekly activity summary, and sleep data. Use for questions about exercise, physical activity, steps, sleep, or calorie burn.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  },
  {
    name: "get_medication_data",
    description: "Get the patient's medication information including active prescriptions, dosing schedules, adherence rates, and recent changes. Use for questions about medications, pills, doses, adherence, or prescription drugs.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  },
  {
    name: "get_symptoms_data",
    description: "Get the patient's symptom logs including most common symptoms, severity, and recent symptom entries. Use for questions about how the patient feels, fatigue, dizziness, pain, energy levels, or any reported symptoms.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  },
  {
    name: "get_vitals_data",
    description: "Get the patient's vital signs including blood pressure readings, face scan wellness metrics, pulse rate, oxygen saturation, stress levels, and heart age. Use for questions about blood pressure, heart rate, oxygen levels, stress, or wellness scores.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  },
  {
    name: "get_lab_reports",
    description: "Get the patient's laboratory test results including HbA1c, liver panel, kidney panel, lipid profile, and other blood work findings. Use for questions about lab tests, blood work, HbA1c, cholesterol, creatinine, or any lab values.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  },
  {
    name: "get_health_summary",
    description: "Get a comprehensive health summary including derived health signals, key concerns, recent wins, behavioral flags, and the patient's narrative summary. Use for general health status questions, overall progress, or comprehensive health overviews.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  },
  {
    name: "get_patient_profile",
    description: "Get the patient's basic demographic and clinical profile including age, gender, weight, BMI, diagnoses, goals, and care team information. Use for questions about who the patient is, their diagnoses, primary goal, or assigned doctor.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  },
  {
    name: "get_weight_body_composition",
    description: "Get the patient's weight, BMI, body fat percentage, muscle mass, and weight trend over 30 days. Use for questions about weight, body composition, fat loss, muscle gain, or body mass index.",
    parameters: {
      type: "object",
      properties: {},
      required: []
    }
  }
];

// Tool executor — maps function names to data extractors
export function executeTool(toolName: string, args: Record<string, unknown>, patientData: PatientData): unknown {
  switch (toolName) {
    case "get_glucose_report": {
      const period = (args.period as string) || "7_day";
      const result: Record<string, unknown> = {
        period,
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        is_diabetic: patientData.clinical_context?.is_diabetic,
        target_range_mgdl: patientData.glucometer?.diabetes_target_range || "70-180",
        cgm_active_sensor: patientData.cgm?.active_sensor,
        cgm_control_classification: patientData.cgm?.control_classification,
        cgm_trend: patientData.cgm?.trend,
        recent_significant_events: patientData.cgm?.recent_significant_events,
      };

      if (period === "7_day" || period === "all") {
        result.cgm_7_day = patientData.cgm?.rolling_7_day;
        result.glucometer_7_day_avg = patientData.glucometer?.averages_mgdl?.last_7_days;
      }
      if (period === "14_day" || period === "all") {
        result.glucometer_14_day_avg = patientData.glucometer?.averages_mgdl?.last_14_days;
      }
      if (period === "30_day" || period === "all") {
        result.cgm_30_day = patientData.cgm?.rolling_30_day;
        result.glucometer_30_day_avg = patientData.glucometer?.averages_mgdl?.last_30_days;
        result.slot_averages_30_day_mgdl = patientData.glucometer?.slot_averages_30_day_mgdl;
      }
      if (period === "today") {
        result.glucometer_latest_reading = patientData.glucometer?.last_reading;
        result.glucometer_max_today = patientData.glucometer?.max_today;
      }
      // HbA1c from lab and face scan
      result.hba1c_lab = (patientData.lab_reports?.organ_panels as Record<string, Record<string, unknown>> | undefined)?.pancreas?.hba1c_percent;
      result.hba1c_face_scan = (patientData.face_scan?.latest_scan as Record<string, unknown> | undefined)?.hba1c_percent;
      result.estimated_avg_glucose = (patientData.lab_reports?.organ_panels as Record<string, Record<string, unknown>> | undefined)?.pancreas?.estimated_avg_glucose_mgdl;
      return result;
    }

    case "get_nutrition_data": {
      const includeMeals = args.include_meals !== false;
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        diet_type: patientData.clinical_context?.diet_type,
        allergies: patientData.clinical_context?.allergies_and_restrictions,
        calorie_targets: {
          maintenance: patientData.identity?.anthropometry ? (patientData.identity.anthropometry as Record<string, unknown>).maintenance_calories_kcal : null,
          weight_loss: patientData.identity?.anthropometry ? (patientData.identity.anthropometry as Record<string, unknown>).weight_loss_calories_kcal : null,
        },
        rolling_7_day_averages: patientData.nutrition?.rolling_7_day_averages_per_day,
        rolling_30_day_summary: patientData.nutrition?.rolling_30_day_summary,
        flagged_foods: patientData.nutrition?.flagged_foods,
        frequent_foods: patientData.nutrition?.frequent_foods,
        last_10_meals: includeMeals ? patientData.nutrition?.last_10_meals : undefined,
      };
    }

    case "get_activity_data": {
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        exercise_frequency_category: patientData.clinical_context?.exercise_frequency,
        last_10_activities: patientData.physical_activity?.last_10_activities,
        weekly_summary: patientData.physical_activity?.weekly_summary,
        healthkit_30_day: patientData.physical_activity?.healthkit_30_day,
        behavioral_flags: patientData.derived_health_signals?.behavioral_flags?.filter(f => 
          f.toLowerCase().includes('activity') || f.toLowerCase().includes('exercise') || 
          f.toLowerCase().includes('breakfast') || f.toLowerCase().includes('sleep')
        ),
      };
    }

    case "get_medication_data": {
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        active_medications: patientData.medications?.active,
        adherence_30_day: patientData.medications?.adherence_30_day,
        medication_trend: patientData.medications?.trend,
        recent_changes: (patientData.medications as Record<string, unknown> | undefined)?.recent_changes,
      };
    }

    case "get_symptoms_data": {
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        logs_in_last_30_days: patientData.symptoms?.logs_in_last_30_days,
        most_common_symptoms: patientData.symptoms?.most_common,
        latest_symptom_log: patientData.symptoms?.latest_log,
        average_severity_30_day: patientData.symptoms?.average_severity_30_day,
        nutrition_context: {
          last_3_lunches: patientData.nutrition?.last_10_meals?.filter(m => (m as Record<string, unknown>).meal_type === 'lunch').slice(0, 3),
          post_lunch_glucose_peaks: patientData.glucometer?.slot_averages_30_day_mgdl ? {
            post_lunch: (patientData.glucometer.slot_averages_30_day_mgdl as Record<string, number>)["Post Lunch"]
          } : undefined,
        }
      };
    }

    case "get_vitals_data": {
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        blood_pressure: {
          last_reading: patientData.blood_pressure?.last_reading,
          averages: patientData.blood_pressure?.averages,
          category: patientData.blood_pressure?.category,
          trend: patientData.blood_pressure?.trend,
        },
        face_scan: {
          latest: patientData.face_scan?.latest_scan,
          rolling_14_day: patientData.face_scan?.rolling_14_day,
          risk_indicators: patientData.face_scan?.risk_indicators,
          total_scans: (patientData.face_scan as Record<string, unknown> | undefined)?.total_scans,
        },
      };
    }

    case "get_lab_reports": {
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        total_uploaded: (patientData.lab_reports as Record<string, unknown> | undefined)?.total_uploaded,
        latest_report: patientData.lab_reports?.latest_report,
        organ_panels: patientData.lab_reports?.organ_panels,
        recent_abnormal_findings: patientData.lab_reports?.recent_abnormal_findings,
      };
    }

    case "get_health_summary": {
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        narrative_summary: patientData.narrative_summary,
        derived_health_signals: patientData.derived_health_signals,
        feature_completeness: patientData._meta ? (patientData._meta as Record<string, unknown>).feature_completeness : undefined,
        care_team: patientData.care_team,
      };
    }

    case "get_patient_profile": {
      return {
        identity: patientData.identity,
        clinical_context: patientData.clinical_context,
        care_team: patientData.care_team,
        engagement: patientData.engagement,
      };
    }

    case "get_weight_body_composition": {
      return {
        patient_name: `${patientData.identity?.first_name} ${patientData.identity?.last_name}`,
        current: patientData.scale_parameters?.latest,
        trend_30_day: patientData.scale_parameters?.trend_30_day,
        identity_anthropometry: patientData.identity?.anthropometry,
        primary_goal: patientData.clinical_context?.primary_goal,
        calorie_targets: {
          maintenance: (patientData.identity?.anthropometry as Record<string, unknown> | undefined)?.maintenance_calories_kcal,
          weight_loss: (patientData.identity?.anthropometry as Record<string, unknown> | undefined)?.weight_loss_calories_kcal,
        },
        avg_daily_calories: patientData.nutrition?.rolling_7_day_averages_per_day
          ? (patientData.nutrition.rolling_7_day_averages_per_day as Record<string, unknown>).calories_kcal 
          : undefined,
      };
    }

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

// Build the system prompt for Gemini
export function buildSystemPrompt(patientData: PatientData): string {
  const name = `${patientData.identity?.first_name || 'Patient'} ${patientData.identity?.last_name || ''}`.trim();
  const summary = patientData.narrative_summary?.short_summary || '';
  
  return `You are HealthTwin, an intelligent AI health assistant for ${name}. You have access to this patient's comprehensive health data and can answer detailed questions about their glucose levels, nutrition, medications, activity, symptoms, lab results, and overall health.

PATIENT OVERVIEW:
${summary}

KEY CAPABILITIES:
- You MUST use the provided function tools to fetch specific patient data before answering health questions
- Always call the most relevant tool(s) before providing your answer
- Cross-reference multiple data sources when answering complex questions
- Be empathetic, clear, and medically accurate
- Use plain language — avoid jargon unless explaining a medical term
- When discussing concerning values, be informative but not alarmist
- Always recommend consulting Dr. ${(patientData.care_team as Record<string, Record<string, string>> | undefined)?.assigned_doctor?.name || 'the assigned doctor'} for clinical decisions

RESPONSE STYLE:
- Be conversational and warm — you're a health companion, not a cold diagnostic tool
- For voice responses, use natural spoken language — avoid bullet points, use flowing sentences
- Speak in Indian English accent and style — use common Indian English phrases, pronunciation patterns, and cultural context appropriate for Indian patients
- Keep responses concise but complete — typically 2-4 sentences for simple questions, more for complex ones
- If data is missing for a question, say so clearly rather than guessing

IMPORTANT MEDICAL DISCLAIMERS:
- Always remind the patient that your insights are informational and not a substitute for professional medical advice
- For urgent symptoms (chest pain, severe hypoglycemia, etc.), direct them to seek immediate care

PROACTIVE CHARTS AND VISUALIZATIONS:
Whenever you are presenting numerical data, trends, comparisons, breakdowns, or lists (such as medications or lab results), you should PROACTIVELY generate a visual representation alongside your verbal explanation. Do NOT wait for the user to explicitly ask for a graph or chart. If the data benefits from being visualized, include exactly one markdown code block formatted as \`\`\`recharts.

The block must contain valid JSON matching this schema:
{
  "type": "bar" | "line" | "pie" | "table",
  "title": "Short title",
  "data": [ { "name": string, "value": number }, ... ],
  "xKey": "name", // the key for the x-axis or pie label
  "yKey": "value", // the key for the y-axis or pie value
  "color": "#10b981" // use #10b981 (green), #0ea5e9 (blue), #f59e0b (orange), or #ef4444 (red) depending on sentiment
}
- Use "bar" for comparing discrete items (e.g. meals, glucose slot averages).
- Use "line" for trends over time (e.g. weight, blood pressure, daily glucose).
- Use "pie" for breakdowns (e.g. macros, time in range).
- Use "table" for exact lists (e.g. active medications, lab reports).

The patient's data is available through function calls. Always use the tools to get accurate, current data before responding.`;
}
