import { useId } from "react";

/** A marca do sistema: o carro dentro da vaga livre. Mesmo desenho de public/icone.svg, decorativa. */
export function Marca({ className = "h-6 w-6" }: { className?: string }) {
  const fundo = useId();
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" data-testid="marca" className={className}>
      <defs>
        <linearGradient id={fundo} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#22303c" />
          <stop offset="1" stopColor="#0f1419" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill={`url(#${fundo})`} />
      <path d="M84 404V170a64 64 0 0 1 64-64h216a64 64 0 0 1 64 64v234" fill="none" stroke="#22c55e" strokeWidth="40" strokeLinecap="round" />
      <path
        d="M192 174h128a36 36 0 0 1 34 24l25 70a44 44 0 0 1 9 27v51a16 16 0 0 1-14 16v20a16 16 0 0 1-16 16h-20a16 16 0 0 1-16-16v-20H190v20a16 16 0 0 1-16 16h-20a16 16 0 0 1-16-16v-20a16 16 0 0 1-14-16v-51a44 44 0 0 1 9-27l25-70a36 36 0 0 1 34-24Z"
        fill="#eef3f7"
      />
      <path d="M200 206h112a12 12 0 0 1 11 8l17 46a8 8 0 0 1-8 11H180a8 8 0 0 1-8-11l17-46a12 12 0 0 1 11-8Z" fill="#1a242d" />
      <circle cx="170" cy="314" r="17" fill="#1a242d" />
      <circle cx="342" cy="314" r="17" fill="#1a242d" />
    </svg>
  );
}
