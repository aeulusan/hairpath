import type { CareModel } from "./discover-db";

// Display labels for the clinic-stated care model. The UI always pairs these
// with an "as stated by the clinic" qualifier: it is the clinic's claim about
// who performs surgery, never our verdict.
export const CARE_MODEL_LABELS: Record<CareModel, string> = {
  surgeon_performed: "Surgeon-performed",
  surgeon_led_team: "Surgeon-led team",
  technician_performed: "Technician-performed",
  unstated: "Not stated",
};
