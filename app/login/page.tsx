import { Logo } from '@/components/Logo';
import { LoginForm } from './LoginForm';

export default function LoginPage() {
  return (
    <main style={{ maxWidth: 440, paddingTop: '10vh' }}>
      <div className="row" style={{ marginBottom: 24 }}><Logo /><b style={{ fontFamily: '"Space Grotesk", Inter, sans-serif' }}>Mathematics Learning Platform</b></div>
      <div className="card">
        <h1 style={{ fontSize: 30 }}>Sign in</h1>
        <p className="mut">Use the email and password your school gave you.</p>
        <LoginForm />
      </div>
    </main>
  );
}
