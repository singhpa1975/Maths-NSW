'use client';
import { useEffect } from 'react';
export function BodyRole({ role }: { role: string }) {
  useEffect(() => { document.body.className = role; }, [role]);
  return null;
}
