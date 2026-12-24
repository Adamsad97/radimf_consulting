export type DeviceDescription = {
  deviceType: 'computer' | 'phone' | 'tablet' | 'unknown';
  browser: string | null;
  operatingSystem: string | null;
};

type NamedPattern = [name: string, pattern: RegExp];

// L'ordre compte : Edge et Opera se présentent aussi comme Chrome, et Chrome comme Safari.
const BROWSERS: NamedPattern[] = [
  ['Edge', /Edg(e|A|iOS)?\//],
  ['Opera', /OPR\//],
  ['Samsung Internet', /SamsungBrowser\//],
  ['Firefox', /(Firefox|FxiOS)\//],
  ['Chrome', /(Chrome|CriOS)\//],
  ['Safari', /Safari\//],
];
const OPERATING_SYSTEMS: NamedPattern[] = [
  ['iPhone', /iPhone/],
  ['iPad', /iPad/],
  ['Android', /Android/],
  ['Windows', /Windows/],
  ['macOS', /Mac OS X/],
  ['Linux', /Linux/],
];

const findName = (patterns: NamedPattern[], userAgent: string) =>
  patterns.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? null;

/** Appareil et navigateur, déduits de ce qu'annonce le navigateur : une indication pour se repérer, pas une preuve. */
export function describeUserAgent(userAgent: string): DeviceDescription {
  const operatingSystem = findName(OPERATING_SYSTEMS, userAgent);
  const isTablet =
    operatingSystem === 'iPad' ||
    (operatingSystem === 'Android' && !/Mobile/.test(userAgent));
  const isPhone = operatingSystem === 'iPhone' || operatingSystem === 'Android';
  return {
    deviceType: isTablet
      ? 'tablet'
      : isPhone
        ? 'phone'
        : operatingSystem
          ? 'computer'
          : 'unknown',
    browser: findName(BROWSERS, userAgent),
    operatingSystem,
  };
}
