import { ActionForm, Submit } from './ActionForm';
import { markResponse } from '@/app/teacher/actions';

export function MarkForm({ id, max, mark, feedback, label = 'Save mark and feedback' }: { id: string; max: number; mark?: number | null; feedback?: string | null; label?: string }) {
  return (
    <ActionForm action={markResponse.bind(null, id)} className="form">
      <label className="f">Mark out of {max}<input name="mark" type="number" min={0} max={max} step="0.5" inputMode="decimal" defaultValue={mark ?? ''} required /></label>
      <label className="f wide">Feedback to student<textarea name="feedback" rows={3} defaultValue={feedback ?? ''} placeholder="What they did well, and one thing to improve. Maths between $…$ is fine." /></label>
      <div className="wide"><Submit>{label}</Submit></div>
    </ActionForm>
  );
}
