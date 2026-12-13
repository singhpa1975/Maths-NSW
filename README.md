# Mathematics Learning Platform (Years 7–12)

A website for a school's mathematics department with three kinds of account:

- **Administrator:** creates and edits courses, topics, lessons (text with maths, videos, images) and questions. Also manages accounts, classes and teacher assignments, and sees performance across the school.
- **Teacher:** sees their own classes, uses lessons with answers and worked solutions, and sets activities or assessments. Also marks photos of handwritten working, changes marks, follows each student's progress and sends feedback.
- **Student:** sees work that's due, reads lessons and watches videos, and answers questions. Numeric and multiple-choice answers are marked instantly. Students can also upload photos of handwritten solutions and read their marks and feedback.

It comes loaded with the NSW course structure: Stage 4, Stage 5 Core and Paths, and every Year 11 and Year 12 course from Standard to Extension 2, with 104 topics in total. It also includes four sample lessons with questions. Before you use them with students, check topic names and codes against your school's scope and sequence. You can rename, reorder, add or delete any of them from inside the app.

Built with **Next.js** (the website) and **Supabase** (sign-in, database and file storage). Both have free tiers that are enough to start with.

---

## Setting it up (about 20 minutes)

You need a free [Supabase](https://supabase.com) account and a free [Vercel](https://vercel.com) account. A free GitHub account is also needed, because it's the easiest way to give Vercel the code.

### 1. Create the database

1. In Supabase, click **New project**. Pick a region near you (for example *Sydney*) and set a database password.
2. Open **SQL Editor**, paste the whole of `supabase/migrations/0001_schema.sql` and click **Run**. This creates the tables, the security rules that decide who can see what, the marking functions and the file storage.
3. In a new query, paste `supabase/migrations/0002_question_images.sql` and click **Run**. This lets questions have an image.
4. In a new query, paste `supabase/seed.sql` and click **Run**. This loads the NSW courses, topics and sample lessons. It's safe to run again.
5. Go to **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up". Accounts are created by the administrator inside the app.

### 2. Create your administrator account

In **Authentication → Users**, click **Add user → Create new user**. Enter your email and a password and tick **Auto confirm user**.

**The first account ever created becomes the administrator.** Every account after that starts as a student until you change its role in the app.

### 3. Put the website online

1. Upload this folder to a new GitHub repository.
2. In Vercel, click **Add New → Project** and import that repository.
3. Under **Environment Variables**, add the three values from Supabase **Project Settings → API**:

   | Name | Where to find it |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` `public` key |
   | `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (secret: never share it or put it in the code) |

4. Click **Deploy**. Open the address Vercel gives you and sign in with the account from step 2.

To use your school's own web address, add it under the Vercel project's **Settings → Domains**.

### 4. Set up your school

1. **Accounts:** add teachers and students one at a time, or paste many lines at once (`name, email, role, class`), straight from a spreadsheet. Give each person their starting password. They can change it under **Account**.
2. **Classes & teachers:** create classes such as `7MAT1`, choose the course and teacher, and add students.
3. **Courses & content:** open any topic and choose **Add lesson** and **Add question**.

---

## Adding and changing content

Everything below is done by an administrator in the app. No code is needed.

| To… | Go to… |
| --- | --- |
| Add or rename a course, change its order or delete it | **Courses & content**: create a course at the bottom, or open one and choose *Edit course details* |
| Add, rename, reorder or delete a topic | Open the course: *Add a topic* at the bottom; open a topic and choose *Edit topic details* |
| Write a lesson | Open a topic, then **Add lesson** |
| Edit or delete a lesson | Open the lesson, then **Edit lesson** |
| Add a question | Open a lesson, then **Add question**, or **Question bank → New question** |
| Edit, move or delete a question | Open the lesson or **Question bank**, then **Edit** |

**Writing maths.** Put maths between dollar signs, for example `$y = mx + c$`. Use double dollar signs for a line on its own, for example `$$m = \frac{y_2 - y_1}{x_2 - x_1}$$`. This is standard LaTeX, and the editor shows a live preview as you type. In lessons:

- Start a line with `## ` to make a heading.
- Start lines with `- ` to make a list.
- Leave a blank line between paragraphs.

**Question images.** Every question can have one image: a diagram, graph, table or a screenshot of the whole question. In the question editor, choose a file, drag one in, or click the image box and paste a screenshot (Ctrl+V or ⌘V). With an image, typing the question text is optional. Press Enter in the question box to start a new line, for example before parts (a) and (b).

**Videos.** Paste a YouTube or Vimeo link and it plays inside the lesson. Or upload an MP4 file (up to 50 MB on Supabase's free plan). For longer videos, YouTube with the video set to *Unlisted* works well.

**Question types:**

- **Numeric:** marked automatically. Equivalent answers count, so `0.75`, `3/4` and `.75` are all accepted.
- **Multiple choice:** marked automatically.
- **Handwritten:** the student uploads a photo of their working, and the teacher marks it with your marking guide beside it.

Students never see answers or worked solutions until they've answered. The answer key is stored separately, and the database refuses to show it to student accounts.

Editing a question changes it everywhere it's used, including work that's already been set.

---

## How work flows

1. A teacher opens **Assign work**, picks a class and a lesson, ticks the questions, and chooses *Activity* (retries allowed) or *Assessment* (one attempt).
2. Students see it on **My work**. Numeric and multiple-choice questions are marked straight away. Handwritten answers go to the teacher's **Marking** page.
3. The teacher marks them and writes feedback. In **Progress & feedback**, selecting any cell shows that student's answers and lets the teacher change a mark. **Message** sends general feedback.
4. Students see marks, feedback and messages under **Results & feedback**.

Students can also practise any lesson from **Lessons**. Practice answers are marked but don't count towards their results.

---

## Running it on your own computer (optional, for developers)

```bash
cp .env.example .env.local   # then fill in the three values
npm install
npm run dev                  # http://localhost:3000
```

To change the built-in course list or sample lessons, edit `scripts/build_seed.py` and run `npm run seed` to regenerate `supabase/seed.sql`. Most content changes are easier to make in the app itself.

## Where things are

```
supabase/migrations/0001_schema.sql   tables, security rules, marking functions, storage
supabase/seed.sql                     NSW courses, topics and sample lessons
app/learn/…                           course, topic and lesson pages (all roles)
app/admin/…                           admin pages and app/admin/actions.ts (all content and account changes)
app/teacher/…                         classes, assign, marking, progress, review
app/student/…                         my work, results
components/                           lesson view, editors, question components
```

## Security notes

- Every page and every database read is checked against the signed-in person's role. The rules live in the database itself (row-level security), so they hold even if someone bypasses the website.
- Photos of student working are private. Only the student, their teacher and administrators can open them, through links that expire after an hour.
- Keep the `service_role` key secret. It's only used on the server, when an administrator creates, resets or removes accounts.
