export function demoAiEnabled() {
  return process.env.AI_DEMO_ENABLED === 'true';
}

export function isDemoAiSession(session: { role: string; collegeId: string; userId: string }) {
  return demoAiEnabled() && typeof session.role === 'string' &&
    session.collegeId === 'mock-college-id' &&
    session.userId === `mock-${session.role.toLowerCase()}-id`;
}
