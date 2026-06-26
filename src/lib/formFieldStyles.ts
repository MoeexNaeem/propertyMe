/**
 * Empty custom-select / dropdown trigger text (matches --form-hint / input::placeholder in globals.css).
 */
/** Uses globals.css .text-form-hint so it wins over parent text-gray-900 on buttons. */
export const FORM_HINT_CLASS = "text-form-hint";

/** Native text inputs — placeholder also enforced via globals.css. */
export const formTextInputClass =
  "text-gray-900 placeholder-gray-500";

/** Trigger label: grey when empty, dark when a value is chosen. */
export function formTriggerTextClass(hasValue: boolean): string {
  return hasValue ? "text-gray-900" : FORM_HINT_CLASS;
}
