// Brush centre lines, in hundredths of an em above the baseline.
// The actual fonts supply every edge, serif, counter and join.
const titleInk=(()=>{
  const roman={
    F:'M1 75H15V0H2 M15 75H60L62 55 M15 39H43 M43 51V27 M15 0H31',
    M:'M2 0H18 M10 0V75H2 M10 75H15L40 5L65 75H82 M70 75V0 M57 0H82',
    y:'M1 46H24 M11 46L30 4 M40 46H55 M49 46L22 -20Q17 -32 13 -21Q14 -17 18 -20',
    P:'M0 75H16V0H3 M6 75H32C60 75 61 34 32 34H17 M14 0H31',
    G:'M62 74V54Q59 78 35 76C1 74 1 -1 35 -1Q61 -1 59 29 M70 29H43',
    A:'M1 0H23 M10 0L36 78L60 0 M18 25H50 M43 0H73',
    h:'M1 75H14V0H2 M11 24Q15 47 33 47Q44 47 44 32V0 M32 0H56 M9 0H23',
    o:'M28 47C3 47 3 -1 28 -1C52 -1 52 47 28 47',
    t:'M14 58V11Q14 -13 33 10 M0 46H31',
    r:'M1 46H14V0 M14 22Q18 56 36 39 M1 0H28',
    a:'M14 35C7 49 37 53 37 35V8Q37 -6 53 6 M36 25C1 27 3 -3 22 -1Q36 -1 37 13',
    p:'M1 46H14V-25 M14 22C14 54 50 60 50 24C50 -7 16 -10 14 17 M1 -25H27',
    i:'M1 46H14V0 M1 0H27 M14 69L15 69',
    c:'M40 33C41 53 9 56 10 23C10 -7 39 -8 45 15',
    n:'M0 46H14V0 M14 24Q16 47 32 47Q44 47 44 31V0 M1 0H26 M32 0H56',
    u:'M1 46H14V14Q14 -1 25 -1Q44 -1 44 25 M31 46H44V0H57',
    l:'M2 75H16V0 M3 0H30'
  };
  const italic={
    t:'M25 60L12 9Q10 -10 34 13 M3 46H40',
    G:'M73 75L68 54Q69 76 49 76C10 76 -4 -1 31 -1Q47 -1 56 15L59 29 M73 29H45',
    D:'M12 75H27L10 0 M24 75H45C81 75 63 -1 27 0H0',
    R:'M13 75H28L10 0 M27 75H45C74 74 64 39 34 39H20 M32 39C63 39 38 -7 65 2 M1 0H24',
    g:'M43 32C43 55 16 50 15 29C14 8 41 15 43 32 M41 36Q45 48 54 39 M20 19C4 18 -1 3 15 3H35C53 3 43 -26 16 -26C-4 -26 -8 -6 7 2',
    r:'M6 46H17L6 0 M10 15Q24 60 35 39',
    a:'M39 36C32 62 3 38 7 9Q12 -13 33 14 M44 46L34 7Q33 -10 52 15',
    p:'M6 46H19L1 -25 M14 23C26 58 52 53 44 24C40 3 23 -8 12 5 M-9 -25H11',
    h:'M13 75H26L6 0 M12 23Q22 47 35 47Q45 47 36 20L34 5Q39 -9 53 15',
    y:'M0 31C7 65 22 39 30 0 M45 40C64 46 9 -48 -1 -13',
    e:'M8 20C51 24 43 58 19 43C-3 32 1 -24 42 12',
    s:'M34 36C36 55 0 46 15 30L28 20C46 0 8 -10 6 11',
    i:'M6 46H18L7 5Q10 -10 26 15 M23 69H24',
    n:'M5 46H18L6 0 M12 23Q24 48 35 47Q45 47 36 19L34 6Q38 -9 53 15',
    v:'M1 31Q10 59 20 41L13 7C10 -10 39 1 40 42',
    w:'M0 31Q12 60 20 41L10 6Q13 -12 33 11 M43 46L35 9C32 -14 63 4 62 42'
  };

  // Song titles use short, ordered strokes. Lift the pen at each M.
  const song={
    '津':'M10 83L28 69 M4 60L20 47 M5 20H13L30 66 M13 20L17 -8 M32 70H82V36 M28 56H98 M32 42H83 M29 28H90 M25 12H96 M58 84V-8',
    '时':'M11 78V0 M10 74H33V6 M11 46H33 M11 16H33 M38 58H96 M44 45L60 19 M76 83V-4L54 1',
    '红':'M28 84L7 50L34 54 M39 67L8 25L43 33 M5 3L44 17 M41 69H94 M65 69V0 M35 0H96',
    '墙':'M4 52H38 M20 82V20 M4 12L36 25 M34 71H93 M40 67L51 50 M63 84V47 M84 66L72 46 M30 46H97 M40 39V-8 M39 35H86V-7 M53 29V6 M53 25H73V8 M53 12H73 M39 0H86',
    '内':'M14 69V-8 M14 65H86V-4L65 1 M51 84Q52 36 22 19 M49 50Q70 38 73 20',
    '外':'M30 84L4 30 M25 64H47Q42 11 4 -7 M18 49L36 31 M68 83V-8 M68 52Q90 43 94 28',
    '霁':'M14 77H86 M50 77V49 M14 72L5 56 M13 68H91L83 57 M20 60H41 M16 52H42 M58 60H79 M57 52H84 M42 51L52 40 M6 39H94 M80 40Q60 20 5 14 M22 39Q45 18 96 17 M33 15Q34 -4 7 -8 M68 15V-8',
    '重':'M81 81L12 72 M6 62H94 M21 55V18 M20 50H79V19 M21 38H79 M21 24H79 M12 11H89 M50 76V-3 M4 -3H96',
    '湖':'M10 83L25 69 M4 60L19 47 M4 19H13L28 66 M13 20L15 -8 M29 58H64 M44 83V35 M33 39V-4 M33 35H54V4 M33 10H54 M68 80V39Q69 6 50 -8 M68 75H89V-4L73 1 M69 53H89 M69 30H89',
    '叠':'M22 79H75Q56 61 17 60 M27 73L79 60 M11 51H44Q31 36 6 39 M17 55L45 40 M52 54H89Q81 41 50 39 M51 51L89 39 M15 40L7 25 M14 36H91L82 24 M29 32V-3 M29 28H71V-3 M29 17H71 M29 7H71 M6 -3H95',
    '巘':'M19 82V16 M9 67V10L32 17 M29 68V8 M52 84V66 M52 77H71 M39 69V33Q38 2 26 -8 M37 66H69L64 60 M42 56H68 M50 65V50H67 M44 45V36 M44 43H64V36 M44 38H64 M43 34L50 24 M64 34L57 24 M41 27V-7 M41 24H64V-5L57 -1 M46 18L53 10 M60 18L54 11 M46 10H60 M54 11V-6 M68 50H97 M81 83Q82 13 67 -7 M81 49L96 -6 M87 77L95 58',
    '捻':'M4 59H39 M21 84V-4L5 1 M4 26L39 43 M65 84Q57 61 34 45 M63 80L96 51 M56 65L68 50 M41 46H83L70 25 M43 25L32 3 M51 26V0H91L86 15 M57 30L69 12 M81 25L94 1',
    '银':'M21 84L4 45 M16 69H42 M12 51H39 M4 33H43 M22 51V-2L42 13 M48 81V-3L67 7 M48 76H83V36 M48 59H83 M48 41H83 M62 42Q69 8 96 -4 M90 35L72 18',
    '须':'M36 84L5 51 M36 60L4 25 M39 36L4 -6 M41 77H96 M70 77L60 60 M48 64V16 M48 60H85V17 M68 53Q69 1 31 -7 M69 16L94 -7',
    '臾':'M38 82L18 71 M18 76V22 M18 52H42 M60 72H82V23 M61 52H82 M18 30H82 M50 84V34Q50 3 5 -7 M51 30Q65 1 96 -4',
    '·':'M15 37L18 36',
    '下':'M4 74H96 M48 74V-8 M48 51Q79 43 85 25',
    '上':'M47 83V-1 M47 45H87 M4 -1H96',
    '云':'M15 73H86 M4 46H96 M50 44L16 -1L82 6 M62 30Q88 9 90 -8',
    '翻':'M44 82L5 73 M9 71L20 57 M45 72L35 54 M4 55H51 M27 76V32 M26 54L3 29 M28 51L48 34 M13 33V-7 M13 30H42V-6 M27 30V0 M13 16H42 M13 0H42 M48 77H66V-4L51 0 M50 63L59 42 M49 22L65 35 M70 77H89V-4L72 0 M73 63L82 42 M72 21L89 35',
    '涌':'M11 83L27 69 M4 60L20 47 M6 19H14L32 66 M14 20L17 -8 M47 78H87L65 61 M49 70L69 55 M38 58V-8 M38 53H87V-4L71 1 M38 37H87 M38 19H87 M63 53V-7',
    '成':'M17 64V31Q17 5 4 -8 M17 62H96 M17 45H42Q41 7 34 10L22 13 M56 84Q59 17 93 -5L94 16 M84 51Q72 10 36 -7 M67 82L83 69',
    '繁':'M21 84L4 61 M16 73H55 M6 55H57 M21 68L13 45H55 M20 65H43L40 43 M24 63L34 57 M24 54L34 47 M67 84L52 60 M62 72H96 M87 72Q83 40 41 32 M60 68Q71 44 96 38 M47 43L21 29L56 33 M70 37L13 15L82 20 M64 27L88 10 M50 16V-4L33 0 M35 11L6 -6 M63 10L91 -6',
    '花':'M4 70H96 M35 84V59 M65 84V59 M36 57Q24 32 3 17 M27 38V-8 M56 57V-2H93V17 M88 52Q69 28 34 10',
    '之':'M36 83L52 63 M9 59H81Q59 29 21 14L5 -4 M22 14Q38 -6 96 0',
    '第':'M26 84L4 52 M19 71H51 M26 71L37 57 M64 84L49 55 M59 71H96 M69 71L80 57 M13 51H80V31 M15 38H80 M22 42L16 22H87Q87 -5 77 1L62 5 M50 51V-8 M47 22Q31 3 5 -5',
    '一':'M5 41H96',
    '次':'M8 79L24 61 M5 26H15L34 66 M15 26L16 -5 M55 84L29 37 M49 62H90L78 39 M61 53Q62 6 21 -6 M61 50Q71 5 96 -4',
    '拍':'M4 61H41 M22 84V-4L6 1 M3 28L41 43 M69 84L60 62 M46 68V-8 M46 63H87V-6 M46 33H87 M46 2H87',
    '摄':'M4 60H38 M21 84V-4L5 1 M4 30L40 49 M33 77H93 M46 77V45 M46 66H77 M46 56H77 M34 43L95 49 M77 77V36 M33 32H58Q49 1 25 -7 M36 26L57 1 M63 32H90Q84 3 51 -7 M66 32Q74 4 96 -4',
    昼:'M22 82Q24 42 5 23 M20 77H79V53 M21 58H80 M62 58Q74 33 96 31 M27 44V5 M26 41H70V6 M28 27H70 M28 11H70 M6 -2H97',
    陽:'M10 78H36L20 50Q42 19 19 18 M11 82V-8 M46 82V45 M45 77H81V45 M47 64H81 M46 50H81 M33 40H96 M52 41Q47 24 29 12 M45 29H90Q86 -10 66 -2 M62 29Q54 10 31 -1 M75 28Q60 1 43 -7',
    眠:'M11 79V-1 M10 74H31V2 M12 53H31 M12 33H32 M12 11H31 M46 77H86V51 M46 56H86 M46 82V-3L66 9 M40 34H97 M67 56Q72 -2 95 -4L94 12',
    夜:'M39 84L54 71 M5 68H95 M35 65Q24 40 5 24 M23 47V-8 M59 64Q48 35 34 22 M52 51H86Q73 8 28 -8 M56 45L68 30 M48 36Q63 3 97 -5',
    隠:'M12 80H35L21 50Q46 15 15 15 M11 82V-8 M93 81L40 73 M42 72L51 58 M57 74L67 58 M83 74L71 55 M38 53H87V26 M40 42H86 M38 29H88 M44 19L32 -1 M53 18V-2H84V7 M57 24L71 12 M81 19L94 1',
    染:'M12 83L27 73 M5 71L17 60 M6 50H18L40 79 M20 48V34 M34 68H75V42H92V56 M58 85Q58 43 27 34 M4 27H97 M50 40V-8 M46 27Q33 4 3 -6 M54 27Q74 5 97 0',
    若:'M4 71H96 M34 83V59 M66 83V59 M5 45H95 M51 62Q35 24 4 9 M32 30V-8 M31 27H79V-8 M32 1H80',
    葉:'M4 72H96 M34 83V63 M65 83V63 M5 55H94 M25 65V32H91 M48 68V38H71V65 M4 18H96 M48 32V-8 M43 18Q29 1 2 -7 M54 18Q69 2 97 -2',
    時:'M11 77V0 M11 74H31V5 M11 44H31 M11 11H32 M39 68H92 M64 83V49 M35 48H97 M36 32H97 M76 44V-4L60 0 M44 25L57 10',
    過:'M45 80V49 M46 77H77V49 M77 63H62V49 M37 52V5 M37 49H87V9L76 11 M51 38V15 M51 36H71V17 M51 20H72 M9 81L23 61 M6 48H21V12L6 0 M20 13Q36 -7 96 -1',
    夏:'M6 76H96 M49 76L42 64 M24 67V27 M23 65H76V28 M24 54H76 M23 43H76 M24 32H76 M42 32Q24 11 7 3 M31 22H75Q55 -3 4 -7 M32 21Q53 0 96 -4',
    灯:'M13 62L7 38 M49 64L27 43 M27 82Q28 9 3 -8 M26 23Q42 17 43 2 M35 73H96 M72 73V-4L54 1',
    昨:'M11 76V3 M10 73H32V9 M11 46H32 M11 18H32 M55 83Q49 56 35 43 M49 65H96 M64 65V-8 M64 43H93 M64 21H96',
    日:'M23 77V-6 M23 73H77V-6 M23 38H77 M23 3H77',
    海:'M10 83L26 70 M4 60L19 49 M5 20H14L31 64 M14 20V-7 M50 82L31 51 M43 69H96 M44 60L35 8 M43 57H83Q80 -6 65 -3 M54 50L66 38 M25 33H98 M51 28L64 15 M34 9H95',
    风:'M20 79Q22 6 4 -8 M20 76H75Q75 -4 94 -4V17 M64 66Q52 23 23 5 M30 62Q52 45 63 10',
    閒:'M13 81V-8 M13 76H40V47 M13 64H40 M13 51H40 M59 80V47 M59 76H87V-4L72 0 M59 64H87 M59 51H87 M37 42Q38 9 27 -2 M37 39H64V1L49 4 M36 27H64 M36 14H64'
  };



  // The script face connects letters across their advance boxes.
  const autographs={
    'Tianjin Days':'M-3 64C79 53 116 82 79 73C45 64 17 -20 9 0 M57 19Q28 -17 77 12 M62 30L63 32 M84 13C94 30 60 9 60 2Q60 -5 80 12Q61 -13 109 20L95 0Q138 37 116 7Q108 -11 145 20L103 -43Q94 -29 137 -1 M112 -10Q137 -12 104 -43 M148 25L150 29 M165 26L168 30 M161 19Q134 -19 185 20L171 0Q213 38 195 6Q190 -8 216 17 M296 72C298 83 243 -7 227 -6Q219 -3 258 28C279 28 254 -23 293 14C347 82 303 86 283 54Q269 6 327 35 M326 12C338 34 292 -4 306 1L323 12Q302 -16 349 19Q321 -18 362 18L321 -42Q314 -25 379 20L372 2Q370 -2 363 3Q371 -7 398 17',
    'Beyond the Red Walls':'M31 44C29 54 -10 48 8 64Q81 85 26 10Q-13 -39 11 1C33 36 65 70 86 68Q91 59 50 36C105 59 64 -18 27 2Q24 8 73 6 M81 7Q116 28 91 20C73 9 77 -16 117 19Q87 -16 132 18L89 -43Q87 -22 124 0 M99 -9Q123 -12 89 -43 M148 13C128 -12 155 1 154 23C148 36 130 11 156 8L178 21L164 0Q202 38 184 7Q179 -9 210 15C229 35 197 9 196 3Q195 -4 214 13L249 59L212 5Q206 -7 237 16 M250 39Q288 48 311 44 M275 41Q220 -26 280 20L303 57L264 0Q306 35 282 4Q277 -8 311 18Q330 30 304 10Q293 -13 333 17 M372 43C376 57 326 58 358 71C435 84 351 -13 342 -5Q342 11 390 54C474 112 420 8 390 44Q388 -14 417 4 M427 7Q451 24 438 22Q426 18 426 4Q428 -7 457 15C479 34 443 8 445 1Q447 -3 465 14L499 59L461 5Q454 -7 486 17 M521 43C522 56 472 52 495 69C572 89 528 14 501 -5Q495 1 529 34Q576 78 554 28L539 1Q574 54 615 68L605 61 M589 14C594 33 556 4 565 1L582 12Q566 -8 598 7C624 22 659 74 631 51C603 25 585 -14 614 4C653 28 684 76 655 50C619 14 608 -24 654 19L648 1Q645 -4 641 1Q647 -7 672 17',
    'After the Rain':'M-10 2C43 -14 70 70 87 70L57 1Q53 -6 46 12Q26 40 12 27Q5 14 91 20 M90 13L125 51L62 -43Q98 -32 90 4Q88 12 75 7Q69 -2 94 0L139 41Q81 -28 134 15Q158 36 141 13L132 8Q128 -13 169 20 M112 40Q138 46 173 44 M171 27Q163 24 167 16Q169 13 160 5Q155 -6 186 17 M199 39Q232 47 260 44 M225 40Q170 -27 230 20L252 57L214 0Q252 34 232 5Q226 -8 260 18Q281 30 252 6Q247 -12 282 17 M322 43C326 57 276 58 308 71C385 84 301 -13 292 -5Q292 11 340 54C424 112 370 8 340 44Q338 -14 367 4 M393 13C407 34 357 -1 374 1L391 13Q371 -15 415 19Q384 -21 438 20L424 0Q469 38 444 5Q438 -7 469 17 M419 25L422 29',
    'Lakes and Peaks':'M9 48C71 42 121 90 71 67C49 56 13 -17 1 -5Q5 10 25 16C55 23 37 -15 80 5 M106 13C122 34 70 -3 85 1L102 13Q79 -19 139 37L153 57L111 1 M117 28Q118 20 142 30Q160 33 128 14Q121 -13 154 14Q182 33 156 10Q135 -12 166 2L183 19L177 2Q173 -2 170 1Q174 -7 201 17 M233 13C250 34 196 -3 212 1L228 13Q207 -16 259 20L245 0Q286 37 265 6Q258 -10 287 15C310 34 270 5 278 0Q285 0 298 14L328 59L292 5Q287 -7 317 17 M354 43C356 56 310 59 342 71C417 85 342 -9 326 -6Q326 9 376 54C457 116 381 7 374 43 M371 8Q408 34 376 15Q355 -15 402 9Q432 32 402 17C378 -6 399 -2 408 12Q387 -19 447 37L462 57L420 1 M425 27Q425 20 450 30Q469 33 436 14Q428 -14 465 19L460 2Q455 -2 453 1Q456 -7 483 17',
    'Spun Silver':'M4 -2C45 5 130 80 108 72C88 69 68 0 51 0C34 0 21 37 5 32C-14 21 44 14 91 23 M86 13L115 40L52 -40Q50 -26 103 17Q118 25 100 4Q95 -7 126 17Q94 -15 139 18Q111 -19 163 20L148 0Q191 38 167 5Q161 -7 193 17 M204 -2C245 5 330 80 308 72C288 69 268 0 251 0C234 0 221 37 205 32C186 21 244 14 291 23 M295 19Q267 -18 316 15 M299 24L302 29 M308 8C348 41 364 79 330 41Q276 -27 334 17L326 0L355 21 M355 16Q356 25 361 19 M354 7Q383 29 365 21Q351 11 354 1Q359 -4 389 21 M391 27Q384 23 389 15Q392 12 382 5Q376 -7 408 17',
    'Moments I':'M30 50C-7 6 -11 54 32 69C85 85 -9 -14 6 0C20 9 41 58 62 57Q71 56 28 0C111 86 76 20 58 6Q51 -10 82 10 M94 12C74 -11 103 0 99 24C87 37 80 7 101 8L115 18L104 1Q140 34 119 2Q154 32 134 5Q127 -8 163 18Q185 31 154 7Q149 -12 194 20L179 0Q222 35 199 5Q193 -7 223 15L244 41Q185 -30 246 20L240 2Q236 -2 233 2Q239 -7 263 17 M218 39Q245 47 280 44 M329 59C367 90 291 63 276 42Q261 22 299 33Q315 39 332 33 M326 66Q315 54 278 0L275 4',
    'Summer Clouds':'M4 -2C45 5 130 80 108 72C88 69 68 0 51 0C34 0 21 37 5 32C-14 21 44 14 91 23 M93 18Q62 -13 106 18Q76 -18 121 18L110 1Q147 35 125 2Q162 33 140 4Q136 -5 167 18L156 1Q195 35 172 2Q207 32 186 4Q183 -7 214 18Q237 32 207 7Q203 -12 241 20 M245 27Q237 24 242 14L234 4Q229 -6 260 17 M273 35C301 37 359 82 327 66C282 51 237 -30 309 8 M314 6C354 41 373 78 337 41Q288 -26 336 10 M345 12C326 -12 354 1 351 22C341 39 328 6 353 8L368 18Q339 -12 381 18Q354 -16 392 14C417 35 370 1 384 0Q395 3 405 15L435 59L398 5Q395 -8 426 20L420 2Q415 -2 412 1Q416 -7 443 17',
    'Sea of Flowers':'M4 -2C45 5 130 80 108 72C88 69 68 0 51 0C34 0 21 37 5 32C-14 21 44 14 91 23 M87 7Q117 31 91 17Q73 -11 109 9C134 33 145 16 132 15 M124 19Q90 -7 111 0L127 11Q105 -12 147 17 M169 12C149 -12 177 1 175 22C164 39 153 6 181 8L223 51L160 -43Q193 -33 191 5Q185 11 174 6Q172 -14 217 17 M225 64C308 55 336 87 300 74C265 68 245 -12 226 0 M237 31H279L268 24 M274 5C316 44 332 76 298 41Q249 -25 294 12 M303 12C283 -12 312 2 309 22C298 38 289 7 313 8L329 19Q299 -12 345 17 M349 19Q351 -1 333 1Q331 4 341 14 M357 7Q389 32 365 18Q342 -15 392 20 M395 27Q387 24 392 14L384 4Q380 -7 413 19L408 2Q404 -2 400 1Q407 -7 430 17',
    'First Frames':'M2 64C83 55 114 87 77 74C42 68 22 -12 2 0 M13 31H55L44 24 M58 19Q30 -18 74 20 M61 25L64 29 M80 27Q72 23 77 15L68 5Q63 -6 97 20L92 2Q86 -2 84 2Q89 -8 116 17L134 41Q76 -29 133 17 M107 39Q138 47 169 44 M142 64C223 55 254 87 217 74C182 68 162 -12 142 0 M153 31H195L184 24 M188 13L200 26Q194 23 198 16L190 5Q182 -5 215 15C244 34 227 6 227 14 M219 21Q186 -9 217 5L223 11Q205 -13 248 18L235 1Q272 34 251 2Q286 33 265 4Q261 -7 293 18Q316 31 286 7Q281 -12 316 20L311 2Q308 -2 306 2Q312 -6 337 17',
    'Moments II':'M30 50C-7 6 -11 54 32 69C85 85 -9 -14 6 0C20 9 41 58 62 57Q71 56 28 0C111 86 76 20 58 6Q51 -10 82 10 M94 12C74 -11 103 0 99 24C87 37 80 7 101 8L115 18L104 1Q140 34 119 2Q154 32 134 5Q127 -8 163 18Q185 31 154 7Q149 -12 194 20L179 0Q222 35 199 5Q193 -7 223 15L244 41Q185 -30 246 20L240 2Q236 -2 233 2Q239 -7 263 17 M218 39Q245 47 280 44 M329 59C367 90 291 63 276 42Q261 22 299 33Q315 39 332 33 M326 66Q315 54 278 0L275 4 M362 59C400 90 324 63 309 42Q294 22 332 33Q348 39 366 33 M360 66Q349 54 311 0L308 4',
    'Daydream':'M75 72C51 70 18 -13 1 -7Q0 4 38 29C60 33 35 -5 54 0C81 16 115 83 80 71C48 61 37 -5 105 36 M108 13C116 36 64 -4 86 1L99 11Q79 -16 126 20Q96 -18 139 19C132 7 85 -53 101 -38Q130 -10 108 -9C127 -5 158 20 164 21C139 21 130 -21 164 13L196 60C174 27 129 -31 188 18L191 28Q184 22 189 12Q161 -17 202 10C239 37 193 15 199 1Q205 -5 228 13C258 36 244 11 242 14Q221 16 219 0L237 11Q217 -14 262 19L250 0L277 20L264 0L290 17Q265 -15 306 17',
    'Nightfall':'M34 53C6 8 -16 34 25 61C84 94 26 -5 6 -2Q5 9 43 45C110 98 11 -34 61 8 M71 20Q44 -16 81 13 M75 27L79 31 M102 14C123 37 57 0 80 0L97 14Q47 -57 59 -37Q65 -22 112 10L146 57L105 0Q150 40 121 3Q120 -6 149 11L168 40Q111 -32 176 18 M141 40L204 46 M171 22C213 60 200 65 187 36L138 -43C159 -50 193 17 151 8Q144 -8 196 14C235 43 179 7 183 0Q190 0 201 11C173 -21 222 9 247 35C295 91 210 21 219 0Q230 -3 258 26C320 94 258 41 244 14Q231 -17 274 18',
    'First Leaves':'M-1 63C83 55 105 87 76 74C46 68 15 -12 0 0 M11 31H57 M58 19Q26 -22 76 19L80 28Q71 21 79 12Q52 -18 97 21L88 0Q84 8 83 2Q99 0 134 39Q80 -27 136 18 M106 39Q135 46 170 44 M146 48C222 42 260 103 206 62C176 31 132 -28 143 0Q164 32 194 4Q209 -6 238 16C246 35 212 8 223 1Q229 0 250 13C279 31 272 15 262 14Q244 11 244 0L261 12Q242 -15 285 19L274 0Q294 19 307 21C341 37 289 0 307 0Q324 0 339 21L333 1Q321 8 324 0Q331 -3 357 18',
    'Summer Lights':'M4 0C45 5 130 80 108 72C88 69 68 0 51 0C34 0 21 37 5 32C-14 21 44 14 91 23 M94 19Q63 -14 105 19Q78 -17 132 20L110 0L136 19L124 0L148 18Q126 -15 171 18L155 0L184 18L169 0L199 19Q170 -16 221 13C241 36 196 10 206 0Q216 -1 242 19L246 27L243 14Q215 -16 260 18 M274 48C336 42 395 96 335 67C309 47 258 -24 270 0Q294 31 325 2Q340 -3 356 9 M362 19Q332 -19 382 17 M364 25L370 31 M394 16C408 42 342 -12 375 4L388 14L347 -40Q353 -19 399 9L433 57L394 0Q447 40 411 1Q415 -5 459 43Q400 -30 460 20L453 0Q443 7 448 -1Q455 0 479 19 M430 39L496 45',
    'Sea Breeze':'M4 0C40 3 129 85 108 72C88 69 68 0 51 0C34 0 21 37 5 32C-14 21 44 14 91 23 M85 2C113 22 101 31 87 13Q79 -12 116 14C153 40 121 7 113 10Q96 -14 126 14Q107 -15 149 18 M189 41C181 54 158 43 158 60C158 77 216 73 203 50C188 24 160 -23 156 -10C167 19 234 84 244 66Q243 54 204 36C253 57 218 -13 183 0Q175 8 232 5 M236 13L250 28L241 4Q237 -10 274 18C279 34 246 -2 261 0Q273 2 293 18C315 38 270 1 287 0Q295 1 321 19Q342 29 307 2C339 -2 270 -67 288 -28Q300 -6 334 1Q363 23 344 21Q309 -22 367 18',
    'At Ease':'M-11 2C44 -8 65 73 87 70L57 2Q53 -6 46 12Q26 40 12 27Q5 14 91 20 M85 39L149 44 M114 42Q53 -31 111 18 M122 70Q222 63 200 72C152 68 97 31 155 42C229 54 95 16 130 0C145 -4 157 9 180 -3 M210 12C230 36 164 -7 196 1L208 12Q181 -16 233 21L225 1Q211 8 219 0Q229 -3 258 18C269 38 212 -25 276 18'
  };



  const ns='http://www.w3.org/2000/svg';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const running=new Map();
  let serial=0;
  function svg(name,attrs){
    const node=document.createElementNS(ns,name);
    for(const [attr,value] of Object.entries(attrs))node.setAttribute(attr,value);
    return node;
  }

  // Range keeps the browser's kerning, letter spacing and responsive line breaks.
  function traceLetters(el){
    const box=el.getBoundingClientRect(), letters=[];
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const range=document.createRange();
    const context=document.createElement('canvas').getContext('2d');
    while(walker.nextNode()){
      const node=walker.currentNode, style=getComputedStyle(node.parentElement);
      const size=parseFloat(style.fontSize);
      const alphabet=el.matches('.title')?song:style.fontStyle==='italic'?italic:roman;
      context.font=style.fontStyle+' '+size+'px '+style.fontFamily;
      const ascent=context.measureText('A').fontBoundingBoxAscent;
      for(let i=0;i<node.length;i++){
        const ch=node.data[i];
        if(/\s/.test(ch))continue;
        if(!alphabet[ch]||!Number.isFinite(ascent))return [];
        range.setStart(node,i);
        range.setEnd(node,i+1);
        const rect=range.getBoundingClientRect();
        letters.push({d:alphabet[ch],x:rect.left-box.left,y:rect.top-box.top+ascent,size});
      }
    }
    return letters;
  }

  // Each entry gives individual character durations, signature onset and duration,
  // and a change of pace. Positive values linger on the first strokes.
  const scores={
    '津时':       [[540,410],560,940,.10],
    '閒':         [[1170],815,1060,-.22],
    '昼陽眠':     [[385,470,425],675,1120,-.13],
    '夜隠染':     [[520,390,310],650,895,.38],
    '若葉時':     [[300,380,320],500,905,.12],
    '過夏灯':     [[415,330,475],625,1060,-.32],
    '昨日海风':   [[300,195,340,355],610,1050,-.18],
    '红墙内外':   [[315,405,245,290],660,1190,.15],
    '重湖叠巘':   [[290,375,345,515],780,1160,-.10],
    '捻银':       [[470,525],570,980,-.16],
    '须臾·下':    [[365,395,130,335],690,1020,-.12],
    '霁':         [[1110],780,1110,.06],
    '须臾·上':    [[365,395,130,270],660,930,.12],
    '云翻涌成夏': [[230,380,335,265,340],720,1130,.07],
    '繁花之海':   [[425,305,200,370],660,1110,-.12],
    '第一次拍摄': [[335,140,245,295,345],650,1000,0]
  };
  function draw(el,delay,score){

    const signature=el.matches('.signature'), chinese=el.matches('.title');
    const size=parseFloat(getComputedStyle(el).fontSize);
    const d=autographs[el.textContent];
    const letters=signature?(typeof d==='string'?[{d,x:parseFloat(getComputedStyle(el).paddingLeft),y:el.offsetHeight/2+.144*size,size}]:[]):traceLetters(el);
    if(!letters.length||!el.offsetWidth){
      el.animate([{opacity:0},{opacity:1}],{duration:380,delay,fill:'backwards'});
      return;
    }
    const id='title-pen-'+(++serial);
    const defs=svg('svg',{width:0,height:0,'aria-hidden':'true',style:'position:absolute;pointer-events:none'});
    const mask=svg('mask',{id,maskUnits:'userSpaceOnUse',x:-size,y:-size,width:el.offsetWidth+2*size,height:el.offsetHeight+2*size});
    defs.append(mask);
    const pen=signature?11:chinese?13:17;
    const beats=chinese&&score?.[0].length===letters.length?score[0]:null;
    const overlap=65;
    const duration=beats?beats.reduce((a,b)=>a+b)-overlap*(beats.length-1):
      signature?(score?.[2]??1020):chinese?780:1320;
    const defaultSpan=signature?duration:chinese?470:370;
    const step=(duration-defaultSpan)/Math.max(1,letters.length-1);
    const passes=[];
    let cursor=delay;
    for(const [i,letter] of letters.entries()){
      const scale=letter.size/100;
      const group=svg('g',{transform:`translate(${letter.x} ${letter.y}) scale(${scale} ${-scale})`,
        fill:'none',stroke:'white','stroke-width':pen,'stroke-linecap':'round','stroke-linejoin':'round'});
      const paths=letter.d.split(/ (?=M)/).map(d=>{
        const path=svg('path',{d,pathLength:1,'stroke-dasharray':'1.1 2','stroke-dashoffset':1.1,opacity:0});
        group.append(path);
        return {path,length:Math.max(20,path.getTotalLength())};
      });
      const length=paths.reduce((sum,p)=>sum+p.length,0);
      const span=beats?beats[i]:defaultSpan;
      const origin=beats?cursor:delay+step*i;
      cursor+=span-overlap;
      const pause=beats?.length===1?Math.min(22,span*.23/paths.length):0;
      const travel=span-pause*(paths.length-1);
      const pace=t=>t+(score?.[3]??0)*t*(1-t);
      let distance=0;
      for(const [j,p] of paths.entries()){
        const from=pace(distance/length);
        distance+=p.length;
        const time=travel*(pace(distance/length)-from);
        passes.push({path:p.path,start:origin+travel*from+j*pause,time});
      }
      mask.append(group);
    }
    const finish=svg('rect',{x:-size,y:-size,width:el.offsetWidth+2*size,height:el.offsetHeight+2*size,fill:'white',opacity:0});
    mask.append(finish);
    document.body.append(defs);
    const cleanup=()=>{
      el.style.removeProperty('mask-image');
      defs.remove();
      running.delete(el);
    };
    running.set(el,cleanup);
    el.style.maskImage='url(#'+id+')';
    for(const {path,start,time} of passes){
      path.animate([{strokeDashoffset:1.1,opacity:0},{opacity:1,offset:.065},{strokeDashoffset:0,opacity:1}],
        {duration:time,delay:start,easing:signature?'cubic-bezier(.24,.17,.56,.99)':'cubic-bezier(.32,.12,.26,.98)',fill:'forwards'});
    }
    // Let the hairlines at the ends of the serifs settle into the native text.
    const end=finish.animate([{opacity:0},{opacity:1}],{duration:140,delay:delay+duration-55,fill:'forwards'});
    end.onfinish=cleanup;
  }

  function start(el,openingFinished){
    const delay=el.matches('.signature')?470:el.closest('.front')?245:95;
    el.style.visibility='hidden';
    const cancel=()=>{
      clearTimeout(timeout);
      running.delete(el);
      el.style.removeProperty('visibility');
    };
    running.set(el,cancel);
    // Flush layout before waiting so a newly inserted italic run requests its font.
    void el.offsetWidth;
    // Hide before the intro fades. Allow a bounded font wait after it ends.
    let timeout;
    const fonts=document.fonts.ready;
    Promise.resolve(openingFinished).then(()=>{
      if(running.get(el)!==cancel)return;
      timeout=setTimeout(cancel,1400);
      return fonts;
    }).then(()=>{
      if(running.get(el)!==cancel)return;
      cancel();
      if(el.isConnected&&!reduced.matches){
        try{draw(el,delay)}catch{running.get(el)?.()}
      }
    });
  }
  const observer=new IntersectionObserver(items=>{
    for(const {target,isIntersecting} of items){
      if(!isIntersecting||!target.isConnected)continue;
      observer.unobserve(target);
      start(target);
    }
  },{threshold:.1});
  let stopEntrance;
  function enterAlbum(album,openingFinished){
    const title=album.querySelector('.identity .title');
    const signature=album.querySelector('.identity .signature');
    const score=scores[title.textContent];
    const signatureAt=score?.[1]??600;
    const infoAt=signatureAt+(score?.[2]??1020)*.54;
    const animations=[];
    const controls=new AbortController();
    const pending=album.querySelectorAll('.identity .title,.identity .signature,.identity .meta,.album-head .edition,.print');
    for(const node of pending)node.classList.add('ink-wait');
    function reveal(){
      for(const node of pending)node.classList.remove('ink-wait');
    }
    function stop(){
      controls.abort();
      reveal();
      for(const animation of animations)animation.cancel();
      for(const el of [title,signature])running.get(el)?.();
      stopEntrance=null;
    }
    stopEntrance=stop;
    const options={signal:controls.signal,passive:true};
    window.addEventListener('scroll',()=>{if(scrollY>6)stop()},options);
    album.addEventListener('focusin',stop,options);
    album.addEventListener('pointerdown',stop,options);
    // Keep both scripts on the same clock, including direct links with the site intro.
    void title.offsetWidth;
    const fonts=Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1400))]);
    Promise.all([fonts,openingFinished]).then(()=>{
      if(controls.signal.aborted)return;
      reveal();
      if(!album.isConnected||reduced.matches)return stop();
      function lift(node,delay,offset){
        animations.push(node.animate([
          {opacity:0,visibility:'hidden',translate:'0 '+offset+'px'},
          {opacity:1,visibility:'visible',translate:'0 0'}
        ],
          {duration:620,delay,easing:'cubic-bezier(.22,.76,.18,1)',fill:'backwards'}));
      }
      try{
        draw(title,190,score);
        draw(signature,signatureAt,score);
        for(const label of album.querySelectorAll('.identity .meta,.album-head .edition'))lift(label,infoAt,6);
        const wall=album.querySelector('.wall');
        if(wall){
          const cols=Number(getComputedStyle(wall).getPropertyValue('--cols'));
          const prints=wall.querySelectorAll('.print.visible');
          for(const [i,node] of prints.entries()){
            if(node.style.viewTransitionName==='feature')continue;
            lift(node,infoAt+175+Math.min(i,cols+1)*88,16);
          }
        }
      }catch{stop()}
    });
  }
  function reset(){
    stopEntrance?.();
    observer.disconnect();
    for(const cancel of running.values())cancel();
  }
  // Mobile browser chrome changes viewport height while scrolling.
  let width=innerWidth;
  window.addEventListener('resize',()=>{
    if(width===innerWidth)return;
    width=innerWidth;
    stopEntrance?.();
    for(const cancel of running.values())cancel();
  });
  reduced.addEventListener('change',reset);
  function mount(root,openingFinished){
    reset();
    if(reduced.matches||!CSS.supports('mask-image','url(#ink)')||!Element.prototype.animate)return;
    const album=root.querySelector('.album')||root.closest('[data-album]');
    if(album?.querySelector('.identity .signature'))return enterAlbum(album,openingFinished);
    const targets=root.querySelectorAll('.front h1,.section-head h1,.fp-heading h1,.identity .title,.identity .signature,.chapter-caption h2');
    for(const el of targets){
      if(el.matches('h2')){
        // Reserve the heading before the first intersection callback.
        el.style.visibility='hidden';
        running.set(el,()=>{
          el.style.removeProperty('visibility');
          observer.unobserve(el);
          running.delete(el);
        });
        observer.observe(el);
      }else start(el,openingFinished);
    }
  }
  return {mount};
})();
