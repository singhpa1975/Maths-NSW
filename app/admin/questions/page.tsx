import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { PageHead, Empty } from '@/components/ui';
import { MathText, QuestionPrompt } from '@/components/Math';
import { ActionForm, Submit } from '@/components/ActionForm';
import { TopicSelect } from '@/components/TopicSelect';
import { topicOptions } from '@/lib/options';
import { deleteQuestion } from '../actions';
import { qTypeLabel, type Question } from '@/lib/types';

export default async function Bank({ searchParams }: { searchParams: Promise<{ topic?: string; type?: string; q?: string }> }) {
  const sp = await searchParams;
  const sb = await createClient();
  const topics = await topicOptions(sb);
  let query = sb.from('questions').select('*, lessons(title)').order('created_at', { ascending: false }).limit(300);
  if (sp.topic) query = query.eq('topic_id', sp.topic);
  if (sp.type) query = query.eq('type', sp.type);
  if (sp.q) query = query.ilike('prompt', `%${sp.q}%`);
  const { data } = await query;
  const qs = (data ?? []) as (Question & { lessons: { title: string } | null })[];
  const tmap = new Map(topics.map((t) => [t.id, t]));
  return (
    <>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <PageHead kicker="Administrator" title="Question bank">Every question on the platform. Filter by topic, then edit, move or delete.</PageHead>
        <Link className="btn" href={`/admin/questions/new${sp.topic ? `?topic=${sp.topic}` : ''}`}>New question</Link>
      </div>
      <form className="form card" method="get" style={{ marginBottom: 18 }}>
        <label className="f">Topic<TopicSelect topics={topics} name="topic" defaultValue={sp.topic ?? ''} required={false} /></label>
        <label className="f">Type<select name="type" defaultValue={sp.type ?? ''}><option value="">All types</option><option value="num">Numeric</option><option value="mc">Multiple choice</option><option value="written">Handwritten</option></select></label>
        <label className="f">Search<input name="q" defaultValue={sp.q ?? ''} placeholder="Words in the question" /></label>
        <div className="row" style={{ alignSelf: 'end' }}><button className="btn">Filter</button><Link className="btn quiet" href="/admin/questions">Clear</Link></div>
      </form>
      {qs.length ? (
        <div className="card scroll">
          <table className="stack-t">
            <thead><tr><th>Question</th><th>Topic</th><th>Lesson</th><th>Type</th><th>Marks</th><th></th></tr></thead>
            <tbody>
              {qs.map((q) => (
                <tr key={q.id}>
                  <td style={{ minWidth: 240 }}><QuestionPrompt q={q} className="" small /></td>
                  <td className="small">{tmap.get(q.topic_id)?.label}<br /><span className="mut">{tmap.get(q.topic_id)?.course}</span></td>
                  <td className="small">{q.lessons ? <Link href={`/learn/lesson/${q.lesson_id}`}>{q.lessons.title}</Link> : <span className="mut">–</span>}</td>
                  <td className="small">{qTypeLabel[q.type]}</td>
                  <td>{q.marks}</td>
                  <td><div className="row" style={{ flexWrap: 'nowrap' }}>
                    <Link className="btn quiet" href={`/admin/questions/${q.id}/edit`}>Edit</Link>
                    <ActionForm action={deleteQuestion.bind(null, q.id)}><Submit className="btn quiet" confirm="Delete this question and students' answers to it?">Delete</Submit></ActionForm>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty>No questions match. Try clearing the filters, or add one.</Empty>}
    </>
  );
}
