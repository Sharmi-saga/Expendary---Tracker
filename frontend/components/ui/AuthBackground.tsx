'use client';
import React from 'react';
import { useDarkPage } from '../../lib/useDarkPage';

/** Same smooth navy / orange / blue glow background as the login page. Place as first child of a `relative overflow-hidden` wrapper. */
export default function AuthBackground() {
  useDarkPage();
  return (
    <>
      <div className="fixed inset-0 bg-[linear-gradient(160deg,#0F2547_0%,#0B1B38_55%,#07122A_100%)]" />
      <div className="login-orb fixed -top-40 -left-32 w-[44rem] h-[44rem] rounded-full mix-blend-screen blur-[140px] bg-[radial-gradient(circle,rgba(255,120,61,0.75)_0%,rgba(255,120,61,0)_70%)]" />
      <div className="login-orb login-orb-slow fixed top-1/4 -right-40 w-[46rem] h-[46rem] rounded-full mix-blend-screen blur-[140px] bg-[radial-gradient(circle,rgba(59,130,246,0.50)_0%,rgba(59,130,246,0)_70%)]" />
      <div className="login-orb fixed -bottom-52 left-1/4 w-[40rem] h-[40rem] rounded-full mix-blend-screen blur-[140px] bg-[radial-gradient(circle,rgba(167,139,250,0.30)_0%,rgba(167,139,250,0)_70%)]" />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
    </>
  );
}
