import React from 'react';
import { CURRENCIES } from '../../lib/currencies';

export default function CurrencyOptions() {
  return (
    <>
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.code} ({c.symbol}) - {c.name}
        </option>
      ))}
    </>
  );
}
