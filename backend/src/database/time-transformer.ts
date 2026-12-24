/** PostgreSQL rend « 09:30:00 » ; l'application n'utilise que « 09:30 ». */
export const timeTransformer = {
  to: (time: string): string => time,
  from: (time: string): string => time.slice(0, 5),
};
