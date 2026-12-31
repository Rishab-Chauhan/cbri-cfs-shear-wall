import { CompactField } from "./ui";

export default function CSectionInput({ section, onChange }) {
  const webT = section.webThickness ?? section.thickness ?? "";
  const flangeT = section.flangeThickness ?? section.thickness ?? "";
  const lipT = section.lipThickness ?? section.flangeThickness ?? section.thickness ?? "";

  const handleFlangeThicknessChange = (value) => {
    onChange("flangeThickness", value);
    onChange("thickness", value);
  };

  const fields = [
    ["Web Length", "webLength", section.webLength],
    ["Flange Width", "flangeWidth", section.flangeWidth],
    ["Lip Length", "lipLength", section.lipLength],
    ["Web Thickness", "webThickness", webT],
    ["Flange Thickness", "flangeThickness", flangeT],
    ["Lip Thickness", "lipThickness", lipT],
  ];

  return (
    <div className="space-y-1.5">
      {fields.map(([label, key, value]) => (
        <CompactField
          key={key}
          label={label}
          unit="mm"
          step="any"
          value={value}
          onChange={
            key === "flangeThickness"
              ? handleFlangeThicknessChange
              : (next) => onChange(key, next)
          }
        />
      ))}
      <label className="flex items-center gap-2 text-[12px] text-slate-700">
        <input
          type="checkbox"
          checked={Boolean(section.includeRadius)}
          onChange={(e) => onChange("includeRadius", e.target.checked)}
        />
        Include corner radius (R = 1.5t)
      </label>
      <p className="text-[11px] text-slate-500">
        {section.includeRadius
          ? `Inside radius R = ${Number(Number(section.radius).toFixed(4))} mm`
          : "Sharp corners"}
      </p>
    </div>
  );
}