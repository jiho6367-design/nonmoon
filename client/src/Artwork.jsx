import React from "react";

export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M2 9Q11 7 19 14V36Q12 30 2 31Z" fill="#433bc9" />
        <path d="M38 9Q29 7 21 14V36Q28 30 38 31Z" fill="#6961ed" />
        <path
          d="M20 11Q15 5 7 3V7Q14 7 20 11ZM20 11Q25 5 33 3V7Q26 7 20 11Z"
          fill="#3832aa"
        />
        <circle cx="20" cy="5" r="3.5" fill="#f8b733" />
      </svg>
      nonmoon
    </span>
  );
}

// An open notebook, its orbit and a pencil. All coordinates are local SVG units.
export function Desk() {
  return (
    <svg
      viewBox="0 0 520 245"
      fill="none"
      className="desk-art"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="graph"
          x="0"
          y="0"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r=".85" fill="#5653c6" opacity=".45" />
        </pattern>
        <linearGradient id="inside">
          <stop stopColor="white" />
          <stop offset=".75" stopColor="#f9faff" />
          <stop offset="1" stopColor="#d9dbff" />
        </linearGradient>
        <linearGradient id="outside">
          <stop stopColor="#dfe2ff" />
          <stop offset=".27" stopColor="#fff" />
          <stop offset="1" stopColor="#f7f7ff" />
        </linearGradient>
      </defs>
      <circle cx="273" cy="147" r="190" fill="url(#graph)" />
      <circle
        cx="263"
        cy="148"
        r="140"
        stroke="#cacafa"
        strokeDasharray="3 5"
      />
      <circle cx="263" cy="148" r="165" stroke="#d4d4fd" />
      <circle cx="332" cy="71" r="59" fill="#ffcc5b" />
      <path
        d="M34 191C54 96 436 -17 486 44S297 228 97 217"
        stroke="#9897e4"
        strokeWidth="1.25"
      />
      <ellipse
        cx="270"
        cy="205"
        rx="180"
        ry="14"
        fill="#c0bffa"
        opacity=".52"
      />
      <path
        d="M77 170L149 50L279 78L427 54L454 178L266 214Z"
        fill="#37349c"
        stroke="#37349c"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M77 165L149 45L279 73L427 49L454 173L266 209Z"
        fill="#6d64ef"
        stroke="#5850d7"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M89 164L151 49Q230 45 279 75Q335 37 419 54L443 170Q329 175 265 204Q208 173 89 164Z"
        fill="#b1b3f6"
        stroke="#6867cf"
        strokeWidth="1.3"
      />
      {[0, 1, 2].map((n) => (
        <g
          key={n}
          transform={`translate(0 ${-n * 3})`}
          stroke="#8789dc"
          strokeWidth="1.15"
        >
          <path
            d="M265 201Q215 170 89 160L151 49Q223 43 279 75L265 201Z"
            fill="url(#inside)"
          />
          <path
            d="M265 201Q306 168 443 165L418 54Q338 41 279 75L265 201Z"
            fill="url(#outside)"
          />
        </g>
      ))}
      <path
        d="M265 195Q230 146 113 136L163 30Q226 29 279 69Z"
        fill="url(#inside)"
        stroke="#8b8bdc"
        strokeWidth="1.2"
      />
      <path
        d="M265 195Q319 143 426 144L404 32Q324 28 279 69Z"
        fill="url(#outside)"
        stroke="#8b8bdc"
        strokeWidth="1.2"
      />
      <path
        d="M176 57Q212 61 242 79"
        stroke="#514bd3"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M172 91Q205 97 245 119M304 122Q342 102 394 103"
        stroke="#ffdc82"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i} stroke="#9297c5" strokeWidth="2.3" strokeLinecap="round">
          <path
            d={`M${169 - 4 * i} ${70 + 9 * i}Q206 ${76 + 9 * i} ${251 - 1.5 * i} ${92 + 10 * i}`}
          />
          <path
            d={`M${302 - 1.2 * i} ${81 + 10 * i}Q342 ${57 + 9 * i} ${383 + 2 * i} ${58 + 9 * i}`}
          />
        </g>
      ))}
      <path
        d="M335 156Q346 152 362 149L371 202L356 194L345 208Z"
        fill="#f09d36"
      />
      <path d="M335 156L360 150L366 195L354 189L342 202Z" fill="#ffca53" />
      <g transform="translate(400 15) rotate(32)">
        <rect x="0" y="0" width="16" height="111" rx="3" fill="#3835a3" />
        <rect width="10" height="110" rx="2" fill="#6255df" />
        <path d="M0 110H16L8 136Z" fill="#ffc495" />
        <path d="M5 126H11L8 136Z" fill="#312973" />
        <rect y="10" width="16" height="5" fill="#ffeece" />
      </g>
      <g stroke="#4f48cf" fill="#504ad5">
        <path d="M89 41Q89 58 72 58Q89 58 89 75Q89 58 106 58Q89 58 89 41Z" />
        <path d="M478 130Q478 141 467 141Q478 141 478 152Q478 141 489 141Q478 141 478 130Z" />
        <circle cx="38" cy="181" r="5" />
        <circle cx="475" cy="38" r="4" />
      </g>
      <circle cx="121" cy="29" r="4" fill="#ffa52e" />
      <circle cx="71" cy="113" r="7" stroke="#8b80e7" strokeWidth="2" />
      <path d="M172 216Q85 222 48 205" stroke="#9897e4" strokeWidth="1.25" />
    </svg>
  );
}
const inks = [
  ["#dedfff", "#4c48cd", "#ffbf36"],
  ["#c8e9df", "#176f65", "#ffcc70"],
  ["#ffddc6", "#ad4a31", "#f28041"],
  ["#cbe2ff", "#255eaa", "#ffb63e"],
  ["#f5d8ea", "#8b4080", "#c05da6"],
  ["#fee4a9", "#9d5516", "#f89441"],
];
export function Cover({ paper }) {
  const type =
    paper.art ??
    [...paper.id].reduce((sum, x) => sum + x.charCodeAt(0), 0) % inks.length;
  const [bg, ink, sun] = inks[type];
  const lines = Array.from({ length: 16 }, (_, i) => {
    const y = 24 + i * 4;
    switch (type) {
      case 0:
        return (
          <path
            key={i}
            d={`M-10 ${y + 15}C27 ${y - 42} 48 ${y + 55 - i * 4} 98 ${y - 12}`}
          />
        );
      case 1:
        return (
          <ellipse
            key={i}
            cx={38}
            cy={61}
            rx={10 + i * 2.6}
            ry={16 + i * 1.6}
            transform={`rotate(${i * 8} 38 61)`}
          />
        );
      case 2:
        return (
          <path
            key={i}
            d={`M${-45 + i * 6} 113L${14 + i * 3} ${74 - i * 3}L${55 + i * 3} 110`}
          />
        );
      case 3:
        return (
          <ellipse
            key={i}
            cx={42}
            cy={45 + i * 2.8}
            rx={30}
            ry={17 - i * 0.5}
            transform="rotate(-22 42 55)"
          />
        );
      case 4:
        return (
          <rect
            key={i}
            x={14 + i * 0.7}
            y={27 + i}
            width={55 - i * 1.4}
            height={55 - i * 1.4}
            transform={`rotate(${i * 5} 42 59)`}
          />
        );
      default:
        return (
          <path key={i} d={`M-8 ${y}Q15 ${y - 25 - i} 40 ${y} T97 ${y}`} />
        );
    }
  });
  return (
    <svg className="cover" viewBox="0 0 82 106" aria-hidden="true">
      <rect width="82" height="106" fill={bg} />
      <circle
        cx={[54, 30, 54, 32, 49, 60][type]}
        cy={[34, 59, 44, 60, 60, 43][type]}
        r="17"
        fill={sun}
      />
      <g fill="none" stroke={ink} strokeWidth="1.05">
        {lines}
      </g>
      <path d="M3 0V106" stroke={ink} opacity=".21" />
      <path stroke={ink} strokeWidth="2.7" d="M11 12H35M11 17H24" />
    </svg>
  );
}
