import type { TopicOption } from '@/lib/options';

export function TopicSelect({ topics, name = 'topic_id', value, defaultValue, onChange, required = true }: {
  topics: TopicOption[]; name?: string; value?: string; defaultValue?: string; onChange?: (v: string) => void; required?: boolean;
}) {
  const courses = [...new Set(topics.map((t) => t.course))];
  return (
    <select name={name} value={value} defaultValue={value === undefined ? defaultValue : undefined} required={required}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}>
      <option value="">Choose a topic…</option>
      {courses.map((c) => (
        <optgroup key={c} label={c}>
          {topics.filter((t) => t.course === c).map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </optgroup>
      ))}
    </select>
  );
}
