import { COUNTRY_CODES } from "@/lib/phone";

/** Indicatif + numéro mobile money. */
export function PhoneField({
  label = "Numéro mobile money",
}: {
  label?: string;
}) {
  return (
    <div>
      <span className="label mb-1 text-sm">{label}</span>
      <div className="join w-full">
        <select
          name="country"
          className="select join-item w-28"
          defaultValue="+228"
          aria-label="Indicatif"
        >
          {COUNTRY_CODES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} {c.label}
            </option>
          ))}
        </select>
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          className="input join-item w-full"
          placeholder="90 12 34 56"
          required
          aria-label={label}
        />
      </div>
    </div>
  );
}
