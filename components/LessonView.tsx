import Link from 'next/link';
import { MathText } from './Math';
import { StudentQuestion } from './StudentQuestion';
import { KeyQuestion } from './KeyQuestion';
import { embedUrl, fmtDate, lessonHtml, mediaUrl, safeUrl, topicLabel } from '@/lib/util';
import type { Assignment, Course, Lesson, Question, QuestionKey, Response, Role, Topic } from '@/lib/types';

export function Video({ lesson }: { lesson: Lesson }) {
  if (lesson.video_path) return <div className="player"><video controls preload="metadata" src={mediaUrl(lesson.video_path)} /></div>;
  const url = safeUrl(lesson.video_url);
  const em = url && embedUrl(url);
  if (em) return <div className="player"><iframe src={em} title={`Video: ${lesson.title}`} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>;
  if (url) return <a className="video" href={url} target="_blank" rel="noopener noreferrer"><b>Watch the instructional video</b><span className="small">opens in a new tab</span></a>;
  return null;
}

export function LessonView(props: {
  role: Role; lesson: Lesson; topic: Topic; course: Course; questions: Question[]; keys: QuestionKey[];
  responses: Response[]; assignment: Assignment | null; imageUrls: Record<string, string>;
}) {
  const { role, lesson, topic, course, questions, keys, responses, assignment, imageUrls } = props;
  return (
    <div className="split">
      <article>
        <p className="kick">{topicLabel(topic)} · {course.years}</p>
        <h1 style={{ fontSize: 34 }}>{lesson.title}</h1>
        {role === 'admin' && (
          <div className="row" style={{ marginBottom: 8 }}>
            <Link className="btn ghost" href={`/admin/lessons/${lesson.id}/edit`}>Edit lesson</Link>
            <Link className="btn quiet" href={`/admin/questions/new?lesson=${lesson.id}`}>Add question</Link>
          </div>
        )}
        {role === 'teacher' && <p><Link className="btn" href={`/teacher/assign?lesson=${lesson.id}`}>Assign this lesson</Link></p>}
        <Video lesson={lesson} />
        <MathText as="div" className="lesson" html={lessonHtml(lesson.body)} />
        {lesson.image_path && <img className="work" src={mediaUrl(lesson.image_path)} alt={`Diagram for ${lesson.title}`} />}
      </article>
      <section>
        {assignment && (
          <div className="card" style={{ marginBottom: 14 }}>
            <span className={`pill ${assignment.kind === 'assessment' ? 'warn' : ''}`}>{assignment.kind === 'assessment' ? 'Assessment · one attempt' : 'Activity · retries allowed'}</span>{' '}
            <span className="mut small">Due {fmtDate(assignment.due)}</span>
          </div>
        )}
        <h2>{role === 'student' ? (assignment ? 'Questions' : 'Practice questions') : 'Questions and answers'}</h2>
        <div className="stack">
          {questions.map((q, i) =>
            role === 'student' ? (
              <StudentQuestion key={q.id} q={q} n={i + 1} assignmentId={assignment?.id ?? null}
                locked={!!(assignment?.kind === 'assessment' && responses.some((r) => r.question_id === q.id && (q.type !== 'written' || r.status === 'marked')))}
                resp={responses.find((r) => r.question_id === q.id) ?? null} imageUrl={imageUrls[q.id] ?? ''} />
            ) : (
              <KeyQuestion key={q.id} q={q} n={i + 1} k={keys.find((k) => k.question_id === q.id)} editable={role === 'admin'} back={`/learn/lesson/${lesson.id}`} />
            ),
          )}
          {!questions.length && <div className="empty">No questions in this lesson yet.</div>}
        </div>
      </section>
    </div>
  );
}
