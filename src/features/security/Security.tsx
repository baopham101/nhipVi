import type { PropsWithChildren } from 'react';
export function SecurityProvider({ children }: PropsWithChildren) {
  return <>{children}</>;
}
export function SecurityControl() {
  return null;
}
