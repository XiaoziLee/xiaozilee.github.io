import { readings } from '../lib/catalog';

export function GET() {
  return Response.json(readings.map(({ title, date, url, topic, summary }) =>
    ({ title, date, url, topic, summary })));
}
