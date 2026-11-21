// CoMax hi-fi prototype pass.
// Run once in the "CoMax Wireframes" file: Plugins > Development > CoMax hi-fi prototype.
// It turns the wireframe into a high fidelity, clickable prototype:
//   1. brand colors and iOS style liquid glass surfaces
//   2. real icons (Lucide, the same set the app uses)
//   3. click through links between every screen, plus a flow per role
// Safe to run again: it skips work that is already done.

const ICONS = {"layout-dashboard":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/></svg>","building-2":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 12h4\"/><path d=\"M10 8h4\"/><path d=\"M14 21v-3a2 2 0 0 0-4 0v3\"/><path d=\"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2\"/><path d=\"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16\"/></svg>","users":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><path d=\"M16 3.128a4 4 0 0 1 0 7.744\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/></svg>","layers":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"/><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"/><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"/></svg>","gavel":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m14 13-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381\"/><path d=\"m16 16 6-6\"/><path d=\"m21.5 10.5-8-8\"/><path d=\"m8 8 6-6\"/><path d=\"m8.5 7.5 8 8\"/></svg>","trophy":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2\"/><path d=\"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2\"/><path d=\"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3\"/><path d=\"M4 22h16\"/><path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\"/><path d=\"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3\"/></svg>","scan-line":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><path d=\"M7 12h10\"/></svg>","history":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/><path d=\"M12 7v5l4 2\"/></svg>","settings-2":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 17H5\"/><path d=\"M19 7h-9\"/><circle cx=\"17\" cy=\"17\" r=\"3\"/><circle cx=\"7\" cy=\"7\" r=\"3\"/></svg>","globe":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\"/><path d=\"M2 12h20\"/></svg>","list-checks":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13 5h8\"/><path d=\"M13 12h8\"/><path d=\"M13 19h8\"/><path d=\"m3 17 2 2 4-4\"/><path d=\"m3 7 2 2 4-4\"/></svg>","git-compare-arrows":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5\" cy=\"6\" r=\"3\"/><path d=\"M12 6h5a2 2 0 0 1 2 2v7\"/><path d=\"m15 9-3-3 3-3\"/><circle cx=\"19\" cy=\"18\" r=\"3\"/><path d=\"M12 18H7a2 2 0 0 1-2-2V9\"/><path d=\"m9 15 3 3-3 3\"/></svg>","flask-conical":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2\"/><path d=\"M6.453 15h11.094\"/><path d=\"M8.5 2h7\"/></svg>","house":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/></svg>","flag":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528\"/></svg>","qr-code":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"5\" height=\"5\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"5\" height=\"5\" x=\"16\" y=\"3\" rx=\"1\"/><rect width=\"5\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/><path d=\"M21 16h-3a2 2 0 0 0-2 2v3\"/><path d=\"M21 21v.01\"/><path d=\"M12 7v3a2 2 0 0 1-2 2H7\"/><path d=\"M3 12h.01\"/><path d=\"M12 3h.01\"/><path d=\"M12 16v.01\"/><path d=\"M16 12h1\"/><path d=\"M21 12v.01\"/><path d=\"M12 21v-1\"/></svg>","calendar-days":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 2v3\"/><path d=\"M16 2v3\"/><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M3 9h18\"/><path d=\"M8 13h.01\"/><path d=\"M12 13h.01\"/><path d=\"M16 13h.01\"/><path d=\"M8 17h.01\"/><path d=\"M12 17h.01\"/><path d=\"M16 17h.01\"/></svg>","award":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\"/><circle cx=\"12\" cy=\"8\" r=\"6\"/></svg>","id-card":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13 19a4 4 0 00-8 0\"/><path d=\"M16 10h2\"/><path d=\"M16 14h2\"/><circle cx=\"9\" cy=\"12\" r=\"3\"/><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/></svg>","code-xml":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m18 16 4-4-4-4\"/><path d=\"m6 8-4 4 4 4\"/><path d=\"m14.5 4-5 16\"/></svg>","search":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m21 21-4.34-4.34\"/><circle cx=\"11\" cy=\"11\" r=\"8\"/></svg>","plus":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\"/><path d=\"M12 5v14\"/></svg>","download":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 15V3\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5\"/></svg>","send":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\"/><path d=\"m21.854 2.147-10.94 10.939\"/></svg>","camera":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/></svg>","calendar-plus":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 18h6\"/><path d=\"M16 2v3\"/><path d=\"M19 15v6\"/><path d=\"M21 11.5V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8.3\"/><path d=\"M3 9h18\"/><path d=\"M8 2v3\"/></svg>","play":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\"/></svg>","rotate-ccw":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/></svg>","sparkles":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/><path d=\"M20 2v4\"/><path d=\"M22 4h-4\"/><circle cx=\"4\" cy=\"20\" r=\"2\"/></svg>","eye":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>","eye-off":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\"/><path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\"/><path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\"/><path d=\"m2 2 20 20\"/></svg>","check":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 6 9 17l-5-5\"/></svg>","x":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/></svg>","log-in":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m10 17 5-5-5-5\"/><path d=\"M15 12H3\"/><path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\"/></svg>","upload":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12\"/><path d=\"m17 8-5-5-5 5\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/></svg>","user-check":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 11 2 2 4-4\"/><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/></svg>","bell":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.268 21a2 2 0 0 0 3.464 0\"/><path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\"/></svg>","megaphone":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z\"/><path d=\"M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14\"/><path d=\"M8 6v8\"/></svg>","shield-check":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/><path d=\"m9 12 2 2 4-4\"/></svg>","chevron-right":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m9 18 6-6-6-6\"/></svg>","chevron-left":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15 18-6-6 6-6\"/></svg>","arrow-right":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\"/><path d=\"m12 5 7 7-7 7\"/></svg>","share-2":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\"/><line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\"/></svg>","copy":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/></svg>","clock":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6l4 2\"/></svg>","map-pin":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/></svg>","circle-dot":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"10\"/></svg>","file-text":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/></svg>","pencil":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/><path d=\"m15 5 4 4\"/></svg>","trash-2":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 11v6\"/><path d=\"M14 11v6\"/><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"/><path d=\"M3 6h18\"/><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"/></svg>","funnel":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z\"/></svg>","sun":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/></svg>","moon":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\"/></svg>","log-out":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 17 5-5-5-5\"/><path d=\"M21 12H9\"/><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/></svg>","chevrons-up-down":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m7 15 5 5 5-5\"/><path d=\"m7 9 5-5 5 5\"/></svg>","user-plus":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\"/><line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\"/></svg>","save":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\"/><path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\"/><path d=\"M7 3v4a1 1 0 0 0 1 1h7\"/></svg>","star":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"/></svg>","circle-check":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m16 9-5.5 5.5L8 12\"/></svg>","triangle-alert":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/></svg>","info":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4\"/><path d=\"M12 8h.01\"/></svg>","timer":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/></svg>","lock":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/></svg>","mail":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\"/><rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/></svg>","link":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/></svg>","shuffle":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m18 14 4 4-4 4\"/><path d=\"m18 2 4 4-4 4\"/><path d=\"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22\"/><path d=\"M2 6h1.972a4 4 0 0 1 3.6 2.2\"/><path d=\"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45\"/></svg>","graduation-cap":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\"/><path d=\"M22 10v6\"/><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\"/></svg>","school":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 21v-3a2 2 0 0 0-4 0v3\"/><path d=\"M18 4.933V21\"/><path d=\"m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6\"/><path d=\"m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11\"/><path d=\"M6 4.933V21\"/><circle cx=\"12\" cy=\"9\" r=\"2\"/></svg>","medal":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15\"/><path d=\"M11 12 5.12 2.2\"/><path d=\"m13 12 5.88-9.8\"/><path d=\"M8 7h8\"/><circle cx=\"12\" cy=\"17\" r=\"5\"/><path d=\"M12 18v-2h-.5\"/></svg>","chart-column":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/></svg>","arrow-left-right":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 3 4 7l4 4\"/><path d=\"M4 7h16\"/><path d=\"m16 21 4-4-4-4\"/><path d=\"M20 17H4\"/></svg>","smartphone":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"14\" height=\"20\" x=\"5\" y=\"2\" rx=\"2\" ry=\"2\"/><path d=\"M12 18h.01\"/></svg>","printer":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\"/><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\"/></svg>"};

const report = { glass: 0, buttons: 0, icons: 0, links: 0, hotspots: 0, errors: [] };
const fail = (where, e) => {
  if (report.errors.length < 40) report.errors.push(where + ': ' + (e && e.message ? e.message : String(e)));
};

const rgb = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const rgba = (h, a) => Object.assign(rgb(h), { a });
const WHITE = { r: 1, g: 1, b: 1 };

/* ---------------- helpers ---------------- */

function textsOf(node) {
  if (node.type === 'TEXT') return [node];
  if (!('findAll' in node)) return [];
  return node.findAll((n) => n.type === 'TEXT');
}
function labelOf(node) {
  return textsOf(node)
    .map((t) => t.characters.trim())
    .filter(Boolean)
    .join(' ');
}
// Main components are read once, up front (dynamic page access only allows the async lookup).
const MC = new Map();
async function cacheMains(root) {
  for (const i of root.findAllWithCriteria({ types: ['INSTANCE'] })) {
    if (MC.has(i.id)) continue;
    try {
      MC.set(i.id, await i.getMainComponentAsync());
    } catch (e) {}
  }
}
const mainOf = (i) => MC.get(i.id) || null;
function setNameOf(inst) {
  const mc = mainOf(inst);
  if (!mc) return '';
  return mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name;
}
function isWhiteSurface(n) {
  if (!('fills' in n) || n.fills === figma.mixed || !n.fills.length) return false;
  const f = n.fills.find((p) => p.visible !== false);
  if (!f || f.type !== 'SOLID') return false;
  const c = f.color;
  if (c.r < 0.985 || c.g < 0.985 || c.b < 0.985) return false;
  if ((f.opacity === undefined ? 1 : f.opacity) < 0.9) return false;
  const r = n.cornerRadius === figma.mixed ? 12 : n.cornerRadius || 0;
  return r >= 10 && n.width >= 96 && n.height >= 40;
}
function luminance(n) {
  if (!('fills' in n) || n.fills === figma.mixed || !n.fills.length) return 1;
  const f = n.fills.find((p) => p.visible !== false && p.type === 'SOLID');
  if (!f) return 1;
  return 0.2126 * f.color.r + 0.7152 * f.color.g + 0.0722 * f.color.b;
}

/* ---------------- 1. tokens ---------------- */

async function tokens() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const col = cols.find((c) => c.name === 'Wireframe' || c.name === 'CoMax colors');
  if (!col) return null;
  const mode = col.modes[0].modeId;
  const values = {
    'bg/canvas': '#eeeef2',
    'bg/subtle': '#f7f7f9',
    'bg/muted': '#e9e9ee',
    'line/default': '#e3e3e8',
    'line/strong': '#c9cbd1',
    'accent/default': '#6b1424',
    'accent/soft': '#f6e7ea',
  };
  const vars = {};
  for (const id of col.variableIds) {
    const v = await figma.variables.getVariableByIdAsync(id);
    if (!v) continue;
    vars[v.name] = v;
    if (values[v.name]) v.setValueForMode(mode, rgb(values[v.name]));
  }
  col.name = 'CoMax colors';
  return vars;
}

/* ---------------- 2. liquid glass ---------------- */

function glass(n, strong) {
  n.fills = [{ type: 'SOLID', color: WHITE, opacity: strong ? 0.78 : 0.62 }];
  n.strokes = [{ type: 'SOLID', color: WHITE, opacity: 0.95 }];
  n.strokeWeight = 1;
  n.strokeAlign = 'INSIDE';
  n.effects = [
    { type: 'BACKGROUND_BLUR', blurType: 'NORMAL', radius: 30, visible: true },
    { type: 'DROP_SHADOW', color: rgba('#3d0a14', 0.07), offset: { x: 0, y: 12 }, radius: 32, spread: 0, visible: true, blendMode: 'NORMAL' },
    { type: 'DROP_SHADOW', color: rgba('#000000', 0.04), offset: { x: 0, y: 1 }, radius: 2, spread: 0, visible: true, blendMode: 'NORMAL' },
    { type: 'INNER_SHADOW', color: rgba('#ffffff', 0.9), offset: { x: 0, y: 1 }, radius: 0, spread: 0, visible: true, blendMode: 'NORMAL' },
  ];
  report.glass++;
}
function innerCard(n) {
  n.fills = [{ type: 'SOLID', color: WHITE, opacity: 0.55 }];
  n.strokes = [{ type: 'SOLID', color: rgb('#1a1a1e'), opacity: 0.06 }];
  n.strokeWeight = 1;
  n.strokeAlign = 'INSIDE';
}
// Walk a tree; the outermost white card becomes glass, white cards inside it become soft inner cards.
function walkGlass(node, inside, descendInstances) {
  if (!('children' in node)) return;
  for (const c of node.children) {
    if (c.type === 'INSTANCE' && !descendInstances) continue;
    if (c.type === 'TEXT' || c.type === 'VECTOR') continue;
    let nowInside = inside;
    if ((c.type === 'FRAME' || c.type === 'INSTANCE' || c.type === 'RECTANGLE') && isWhiteSurface(c)) {
      try {
        if (inside) innerCard(c);
        else glass(c, c.width < 700 && c.height > 300 && c.height < 900);
        nowInside = true;
      } catch (e) {
        fail('glass ' + c.name, e);
      }
    }
    walkGlass(c, nowInside, descendInstances);
  }
}

function ambient(frame) {
  const rad = (cx, cy, r, hex, a) => {
    const s = 0.5 / r;
    return {
      type: 'GRADIENT_RADIAL',
      gradientTransform: [
        [s, 0, 0.5 - s * cx],
        [0, s, 0.5 - s * cy],
      ],
      gradientStops: [
        { position: 0, color: rgba(hex, a) },
        { position: 1, color: rgba(hex, 0) },
      ],
    };
  };
  frame.fills = [
    { type: 'SOLID', color: rgb('#eeeef2') },
    rad(0.06, 0.02, 0.42, '#b8475c', 0.32),
    rad(0.96, 0.1, 0.5, '#ffd6de', 0.8),
    rad(0.35, 0.7, 0.5, '#c9cbd1', 0.7),
    rad(0.85, 1.0, 0.55, '#8e1b30', 0.18),
  ];
}

function primaryButton(n) {
  n.fills = [
    {
      type: 'GRADIENT_LINEAR',
      gradientTransform: [
        [0, 1, 0],
        [-1, 0, 1],
      ],
      gradientStops: [
        { position: 0, color: rgba('#8e1b30', 1) },
        { position: 1, color: rgba('#6b1424', 1) },
      ],
    },
  ];
  n.strokes = [{ type: 'SOLID', color: WHITE, opacity: 0.18 }];
  n.strokeWeight = 1;
  n.strokeAlign = 'INSIDE';
  n.effects = [
    { type: 'DROP_SHADOW', color: rgba('#6b1424', 0.3), offset: { x: 0, y: 6 }, radius: 16, spread: 0, visible: true, blendMode: 'NORMAL' },
    { type: 'INNER_SHADOW', color: rgba('#ffffff', 0.28), offset: { x: 0, y: 1 }, radius: 0, spread: 0, visible: true, blendMode: 'NORMAL' },
  ];
  report.buttons++;
}

const NO_GLASS = /^(Icon|Button|Badge|Avatar|Input|Select|Segment|Nav item|Tab item|Note|Logo)$/;

function styleComponents(page) {
  const owners = page.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] }).filter((n) => !(n.type === 'COMPONENT' && n.parent && n.parent.type === 'COMPONENT_SET'));
  for (const o of owners) {
    try {
      if (o.name === 'Button') {
        const variants = o.type === 'COMPONENT_SET' ? o.children : [o];
        for (const v of variants) if (/primary/i.test(v.name)) primaryButton(v);
        continue;
      }
      if (NO_GLASS.test(o.name)) continue;
      const variants = o.type === 'COMPONENT_SET' ? o.children : [o];
      for (const v of variants) {
        if (isWhiteSurface(v)) {
          glass(v, false);
          walkGlass(v, true, false);
        } else walkGlass(v, false, false);
      }
    } catch (e) {
      fail('component ' + o.name, e);
    }
  }
}

function screenFrames(page) {
  const out = [];
  for (const s of page.children) {
    if (s.type !== 'SECTION') continue;
    for (const f of s.children) if (f.type === 'FRAME' && !/^Notes/.test(f.name)) out.push(f);
  }
  return out;
}

function styleScreens(frames) {
  for (const f of frames) {
    try {
      if (luminance(f) > 0.8) ambient(f);
      walkGlass(f, false, false);
    } catch (e) {
      fail('screen ' + f.name, e);
    }
  }
}

/* ---------------- 3. icons ---------------- */

async function buildIcons(page, vars) {
  let base = page.findOne((n) => n.type === 'COMPONENT' && (n.name === 'Icon' || n.name === 'Name=circle-dot'));
  if (!base) {
    const set = page.findOne((n) => n.type === 'COMPONENT_SET' && n.name === 'Icon');
    return set || null;
  }
  if (base.parent && base.parent.type === 'COMPONENT_SET') return base.parent;

  const size = Math.round(base.width) || 20;
  const stroke = vars && vars['text/secondary'];
  const paint = () => {
    const p = { type: 'SOLID', color: rgb('#4a4a52') };
    return stroke ? figma.variables.setBoundVariableForPaint(p, 'color', stroke) : p;
  };
  const glyph = (svg) => {
    const g = figma.createNodeFromSvg(svg);
    g.name = 'glyph';
    g.fills = [];
    g.rescale(size / 24);
    for (const v of g.findAll((x) => x.type === 'VECTOR' || x.type === 'ELLIPSE' || x.type === 'RECTANGLE' || x.type === 'LINE' || x.type === 'POLYGON')) {
      if (v.strokes && v.strokes.length) v.strokes = [paint()];
      v.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    }
    g.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    return g;
  };

  // The old placeholder becomes the "circle-dot" variant, so every existing instance stays linked.
  base.strokes = [];
  base.fills = [];
  try {
    base.dashPattern = [];
  } catch (e) {}
  for (const c of [...base.children]) c.remove();
  const g0 = glyph(ICONS['circle-dot']);
  base.appendChild(g0);
  g0.x = 0;
  g0.y = 0;
  base.name = 'Name=circle-dot';

  const comps = [base];
  for (const [name, svg] of Object.entries(ICONS)) {
    if (name === 'circle-dot') continue;
    const c = figma.createComponent();
    c.resizeWithoutConstraints(size, size);
    c.fills = [];
    c.name = 'Name=' + name;
    page.appendChild(c);
    const g = glyph(svg);
    c.appendChild(g);
    g.x = 0;
    g.y = 0;
    comps.push(c);
  }
  const parent = base.parent;
  const set = figma.combineAsVariants(comps, parent);
  set.name = 'Icon';
  set.layoutMode = 'HORIZONTAL';
  set.layoutWrap = 'WRAP';
  set.primaryAxisSizingMode = 'FIXED';
  set.counterAxisSizingMode = 'AUTO';
  set.resize(15 * (size + 16) + 16, set.height);
  set.itemSpacing = 16;
  set.counterAxisSpacing = 16;
  set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 16;
  set.cornerRadius = 16;
  set.strokes = [{ type: 'SOLID', color: rgb('#9747ff') }];
  set.dashPattern = [4, 4];
  set.description = 'Lucide icons, the same set the app uses. Swap with the Name property.';
  return set;
}

const NAV_ICON = {
  organizer: { Overview: 'layout-dashboard', Registrations: 'building-2', Teams: 'users', Stages: 'layers', Judging: 'gavel', Results: 'trophy', Attendance: 'scan-line', History: 'history', Settings: 'settings-2', Public: 'globe' },
  judge: { 'My queue': 'list-checks', Queue: 'list-checks', Corrections: 'git-compare-arrows', Similarity: 'flask-conical', Public: 'globe' },
  coordinator: { Overview: 'house', Teams: 'users', Check: 'scan-line', Schedule: 'calendar-days', Results: 'award', Public: 'globe' },
  participant: { Home: 'house', Rounds: 'code-xml', Digital: 'qr-code', ID: 'qr-code', Schedule: 'calendar-days', Results: 'award', Public: 'globe' },
};
const KEYWORD_ICON = [
  ['search', 'search'], ['export', 'download'], ['download', 'download'], ['submit', 'send'], ['send', 'send'],
  ['scan', 'camera'], ['add to calendar', 'calendar-plus'], ['run', 'play'], ['reset', 'rotate-ccw'],
  ['auto assign', 'sparkles'], ['allocation', 'shuffle'], ['publish', 'award'], ['release', 'eye'], ['hide', 'eye-off'],
  ['verify', 'circle-check'], ['approve', 'check'], ['reject', 'x'], ['cancel', 'x'], ['clear', 'x'],
  ['confirm', 'shield-check'], ['compare', 'git-compare-arrows'], ['sign in', 'log-in'], ['sign out', 'log-out'],
  ['public', 'globe'], ['share', 'share-2'], ['add', 'plus'], ['new', 'plus'], ['post', 'megaphone'], ['save', 'save'],
  ['discard', 'rotate-ccw'], ['consent', 'shield-check'], ['guardian', 'shield-check'], ['member change', 'arrow-left-right'],
  ['check in', 'scan-line'], ['present', 'user-check'], ['attendance', 'user-check'], ['institution', 'building-2'],
  ['school', 'school'], ['team', 'users'], ['judge', 'gavel'], ['correction', 'pencil'], ['similar', 'flask-conical'],
  ['flag', 'flask-conical'], ['round', 'code-xml'], ['code', 'code-xml'], ['test', 'code-xml'], ['stage', 'layers'],
  ['session', 'calendar-days'], ['schedule', 'calendar-days'], ['calendar', 'calendar-days'], ['result', 'trophy'],
  ['award', 'award'], ['medal', 'medal'], ['winner', 'trophy'], ['score', 'chart-column'], ['mark', 'chart-column'],
  ['audit', 'history'], ['history', 'history'], ['announce', 'megaphone'], ['time', 'clock'], ['venue', 'map-pin'],
  ['email', 'mail'], ['link', 'link'], ['copy', 'copy'], ['print', 'printer'], ['phone', 'smartphone'], ['id', 'qr-code'],
  ['qr', 'qr-code'], ['setting', 'settings-2'], ['lock', 'lock'], ['open', 'arrow-right'], ['manage', 'arrow-right'],
  ['queue', 'list-checks'], ['participant', 'graduation-cap'], ['notif', 'bell'], ['theme', 'moon'], ['warning', 'triangle-alert'],
  ['info', 'info'], ['upload', 'upload'], ['star', 'star'], ['live', 'circle-dot'],
];
const EMOJI_ICON = [['📣', 'megaphone'], ['🏅', 'medal'], ['✓', 'circle-check'], ['!', 'triangle-alert'], ['⇄', 'arrow-left-right']];

function roleOf(name) {
  const n = name.toLowerCase();
  if (n.includes('organizer')) return 'organizer';
  if (n.includes('judge')) return 'judge';
  if (n.includes('coordinator')) return 'coordinator';
  if (n.includes('participant') || n.includes('scan mode')) return 'participant';
  return 'public';
}
function roleFromAncestors(node, fallback) {
  let p = node.parent;
  while (p) {
    if (p.type === 'INSTANCE' || p.type === 'COMPONENT' || p.type === 'COMPONENT_SET') {
      const r = roleOf(p.type === 'INSTANCE' ? setNameOf(p) : p.name);
      if (r !== 'public') return r;
    }
    if (p.type === 'SECTION' || p.type === 'PAGE') break;
    p = p.parent;
  }
  return fallback;
}
function pickIcon(text, host, role) {
  const t = text.toLowerCase();
  if (host === 'Nav item' || host === 'Tab item') {
    const map = NAV_ICON[role] || {};
    const key = Object.keys(map).sort((a, b) => b.length - a.length).find((k) => text.startsWith(k));
    if (key) return map[key];
  }
  for (const [e, i] of EMOJI_ICON) if (text.includes(e)) return i;
  for (const [k, i] of KEYWORD_ICON) if (new RegExp('\\b' + k).test(t)) return i;
  return null;
}

function hostOf(icon) {
  let p = icon.parent;
  for (let d = 0; p && d < 4; d++) {
    if (p.type === 'INSTANCE') return p;
    if (p.type === 'COMPONENT' || p.type === 'SECTION' || p.type === 'PAGE') break;
    p = p.parent;
  }
  return null;
}

function swapIcons(root, set, roleHint) {
  const variants = {};
  for (const v of set.children) variants[v.name.replace('Name=', '')] = v;
  const ids = new Set(set.children.map((v) => v.id));
  const icons = root.findAllWithCriteria({ types: ['INSTANCE'] }).filter((i) => mainOf(i) && ids.has(mainOf(i).id));
  for (const i of icons) {
    try {
      const host = hostOf(i);
      const hostName = host ? setNameOf(host) : '';
      let text = host ? labelOf(host) : '';
      if (!text && i.parent) text = labelOf(i.parent).slice(0, 80);
      const role = roleFromAncestors(i, roleHint);
      const name = pickIcon(text, hostName, role);
      if (name && variants[name] && mainOf(i).id !== variants[name].id) {
        i.swapComponent(variants[name]);
        MC.set(i.id, variants[name]);
      }
      i.strokes = [];
      // Icon takes the color of its label, so active and primary states read correctly.
      const label = host ? textsOf(host)[0] : null;
      if (label && label.fills !== figma.mixed && label.fills.length && label.fills[0].type === 'SOLID') {
        const paint = JSON.parse(JSON.stringify(label.fills[0]));
        for (const v of i.findAll((x) => 'strokes' in x && x.strokes.length && x.type !== 'INSTANCE')) v.strokes = [paint];
      }
      report.icons++;
    } catch (e) {
      fail('icon', e);
    }
  }
}

/* ---------------- 4. tidy ups ---------------- */

async function fixTabItem(page) {
  const set = page.findOne((n) => n.type === 'COMPONENT_SET' && n.name === 'Tab item');
  if (!set) return;
  for (const v of set.children) {
    if (v.layoutMode === 'VERTICAL') v.primaryAxisSizingMode = 'AUTO';
    else if (v.layoutMode === 'HORIZONTAL') v.counterAxisSizingMode = 'AUTO';
    for (const t of textsOf(v)) {
      for (const s of t.getStyledTextSegments(['fontName'])) await figma.loadFontAsync(s.fontName);
      t.textAutoResize = 'WIDTH_AND_HEIGHT';
    }
  }
  fitSet(set);
}
function fitSet(set) {
  if (set.layoutMode && set.layoutMode !== 'NONE') return;
  let w = 0, h = 0;
  for (const c of set.children) {
    w = Math.max(w, c.x + c.width);
    h = Math.max(h, c.y + c.height);
  }
  set.resizeWithoutConstraints(w + 20, h + 20);
}

async function tidyScreensPage(page) {
  const byName = {};
  for (const s of page.children) if (s.type === 'SECTION') byName[s.name] = s;
  const p3 = byName['Organizer · Part 3 and sign in'];
  const judges = byName['Judges'];
  const p2 = byName['Organizer · Part 2'];
  if (p3 && judges && p2 && p3.y > judges.y) {
    p3.y = p2.y + p2.height + 300;
    judges.y = p3.y + p3.height + 260;
  }
  if (!page.findOne((n) => n.name === 'Screens title')) {
    await figma.loadFontAsync({ family: 'Inter', style: 'Bold' });
    await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
    const top = Math.min(...page.children.filter((n) => n.type === 'SECTION').map((n) => n.y));
    const box = figma.createFrame();
    box.name = 'Screens title';
    box.layoutMode = 'VERTICAL';
    box.primaryAxisSizingMode = 'AUTO';
    box.counterAxisSizingMode = 'AUTO';
    box.itemSpacing = 14;
    box.fills = [];
    const h = figma.createText();
    h.fontName = { family: 'Inter', style: 'Bold' };
    h.characters = 'CoMax · Hi fi clickable prototype';
    h.fontSize = 72;
    h.letterSpacing = { unit: 'PERCENT', value: -2 };
    h.fills = [{ type: 'SOLID', color: rgb('#1a1a1e') }];
    const s = figma.createText();
    s.fontName = { family: 'Inter', style: 'Regular' };
    s.characters = 'Press Play at the top right, then pick a flow: Sign in, Organizer, Judge, Participant, Coordinator, Public or Mobile. Every sidebar item, tab and main button is linked. Yellow notes explain what a static frame cannot show.';
    s.fontSize = 24;
    s.lineHeight = { unit: 'PERCENT', value: 140 };
    s.fills = [{ type: 'SOLID', color: rgb('#4a4a52') }];
    box.appendChild(h);
    box.appendChild(s);
    s.resize(1500, s.height);
    s.textAutoResize = 'HEIGHT';
    page.appendChild(box);
    box.x = 0;
    box.y = top - box.height - 160;
  }
}

/* ---------------- 5. prototype ---------------- */

const NAV_DEST = {
  organizer: {
    Overview: 'Organizer / Overview', Registrations: 'Organizer / Registrations', Teams: 'Organizer / Teams',
    'Stages and scoring': 'Organizer / Stages and scoring', Judging: 'Organizer / Judging · Assignments',
    Results: 'Organizer / Results', Attendance: 'Organizer / Attendance', History: 'Organizer / History and audit log',
    Settings: 'Organizer / Settings', 'Public event page': 'Public / Event page',
  },
  judge: { 'My queue': 'Judge / My queue', Corrections: 'Judge / Corrections', 'Similarity flags': 'Judge / Similarity compare', 'Public event page': 'Public / Event page' },
  participant: {
    Home: 'Participant / Home', Rounds: 'Participant / Rounds', 'Digital ID': 'Participant / Digital ID',
    Schedule: 'Participant / Schedule', Results: 'Participant / Results', 'Public event page': 'Public / Event page',
  },
  coordinator: { Overview: 'Coordinator / Overview', Teams: 'Coordinator / Teams and consent', 'Check in': 'Coordinator / Check in', 'Public event page': 'Public / Event page' },
};
// Phone tab bars: tab label to phone frame.
const TAB_DEST = {
  organizer: {},
  participant: { Home: 'Mobile / Participant digital ID', ID: 'Mobile / Participant digital ID' },
  judge: { Queue: 'Mobile / Judge scoring' },
  coordinator: { Teams: 'Mobile / Coordinator teams' },
};
// Buttons and list rows, per screen. First match wins.
const BUTTON_DEST = {
  'Organizer / Overview': [
    ['Public page', 'Public / Event page'], ['Results and release', 'Organizer / Results'], ['Edit stages', 'Organizer / Stages and scoring'],
    ['Allocation', 'Organizer / Category allocation'], ['Open judging', 'Organizer / Judging · Assignments'], ['Audit log', 'Organizer / History and audit log'],
    ['institutions waiting', 'Organizer / Registrations'], ['mark corrections', 'Organizer / Judging · Corrections'], ['member changes', 'Organizer / Teams'],
    ['similarity flags', 'Judge / Similarity compare'], ['guardian', 'Organizer / Registrations'], ['requested', 'Organizer / Judging · Corrections'],
    ['locked', 'Organizer / History and audit log'], ['approved', 'Organizer / History and audit log'],
  ],
  'Organizer / Category allocation': [['Run allocation', 'Organizer / Teams']],
  'Organizer / Judging · Corrections': [['Approve', 'Organizer / Judging · Assignments'], ['Reject', 'Organizer / Judging · Assignments']],
  'Organizer / Results': [['Publish awards', 'Public / Event page'], ['🏅', 'Public / Event page']],
  'Judge / My queue': [[/Team |Byte Club/, 'Judge / Evaluate team']],
  'Judge / Evaluate team': [['Your queue', 'Judge / My queue'], ['Submit', 'Judge / My queue']],
  'Judge / Corrections': [['Send request', 'Judge / My queue']],
  'Judge / Similarity compare': [['Clear flag', 'Judge / My queue'], ['Confirm similarity', 'Judge / My queue']],
  'Sign in (demo)': [['View the Spring', 'Public / Event page']],
  'Participant / Home': [['All rounds', 'Participant / Rounds'], ['📣', 'Participant / Schedule']],
  'Participant / Rounds': [['Sum of evens', 'Participant / Coding round (practice)'], ['Palindrome', 'Participant / Coding round (practice)'], ['Practice', 'Participant / Coding round (practice)']],
  'Participant / Coding round (practice)': [['Rounds', 'Participant / Rounds'], ['Submit', 'Participant / Rounds']],
  'Participant / Digital ID': [[/session|round|workshop|day|finale/i, 'Participant / Schedule']],
  'Coordinator / Overview': [
    ['Manage', 'Coordinator / Teams and consent'], ['Check in', 'Coordinator / Check in'], ['guardi', 'Coordinator / Teams and consent'],
    ['member change', 'Coordinator / Teams and consent'], ['Team ', 'Coordinator / Teams and consent'],
  ],
  'Coordinator / Teams and consent': [['Record consent', 'Coordinator / Overview']],
  'Public / Event page': [['Organizer sign in', 'Sign in (demo)'], ['Sign in', 'Sign in (demo)']],
  'Mobile / Participant digital ID': [[/scan|full screen|show/i, 'Mobile / Scan mode (full screen QR)']],
};
// Segmented controls: item label to screen (organizer only).
const SEGMENT_DEST = [
  ['All teams', 'Organizer / Teams'], ['Category allocation', 'Organizer / Category allocation'],
  ['Assignments', 'Organizer / Judging · Assignments'], ['Corrections', 'Organizer / Judging · Corrections'],
];
const ROLE_HOME = [
  [/^chief judge|^judge/i, 'Judge / My queue'], [/^organi[sz]er/i, 'Organizer / Overview'],
  [/^participant/i, 'Participant / Home'], [/^coordinator/i, 'Coordinator / Overview'],
];

const EASE = { type: 'EASE_OUT' };
const dissolve = { type: 'DISSOLVE', easing: EASE, duration: 0.24 };
const smart = { type: 'SMART_ANIMATE', easing: { type: 'GENTLE' }, duration: 0.45 };
const push = { type: 'MOVE_IN', direction: 'LEFT', matchLayers: false, easing: EASE, duration: 0.32 };

function matches(rule, text) {
  return rule instanceof RegExp ? rule.test(text) : text.includes(rule);
}

async function prototype(page, frames) {
  const byName = {};
  for (const f of frames) byName[f.name] = f;
  const done = new Set();

  async function link(node, destName, screen, transition) {
    const dest = byName[destName];
    if (!dest || dest === screen || done.has(node.id)) return;
    done.add(node.id);
    const reaction = {
      trigger: { type: 'ON_CLICK' },
      actions: [{ type: 'NODE', destinationId: dest.id, navigation: 'NAVIGATE', transition: transition || dissolve, resetScrollPosition: true }],
    };
    try {
      await node.setReactionsAsync([reaction]);
      report.links++;
    } catch (e) {
      // Some layers inside instances cannot hold interactions; put a clear hotspot on top instead.
      try {
        const r = figma.createRectangle();
        r.name = 'Hotspot → ' + destName;
        r.fills = [];
        screen.appendChild(r);
        if (screen.layoutMode && screen.layoutMode !== 'NONE') r.layoutPositioning = 'ABSOLUTE';
        const a = node.absoluteTransform, s = screen.absoluteTransform;
        r.x = a[0][2] - s[0][2];
        r.y = a[1][2] - s[1][2];
        r.resize(Math.max(1, node.width), Math.max(1, node.height));
        await r.setReactionsAsync([reaction]);
        report.hotspots++;
      } catch (e2) {
        fail('link ' + destName, e2);
      }
    }
  }

  for (const screen of frames) {
    const role = roleOf(screen.name);
    const mobile = screen.name.startsWith('Mobile');
    const instances = screen.findAllWithCriteria({ types: ['INSTANCE'] });

    for (const inst of instances) {
      const kind = setNameOf(inst);
      const text = labelOf(inst);
      if (!text) continue;
      try {
        if (kind === 'Nav item' && NAV_DEST[role]) {
          const map = NAV_DEST[role];
          const key = Object.keys(map).sort((a, b) => b.length - a.length).find((k) => text.startsWith(k));
          if (key) await link(inst, map[key], screen, dissolve);
        } else if (kind === 'Tab item' && mobile) {
          const map = TAB_DEST[role] || {};
          const key = Object.keys(map).find((k) => text.startsWith(k));
          if (key) await link(inst, map[key], screen, smart);
        } else if (kind === 'Button' || kind === 'List row' || kind === 'Stat tile') {
          const rules = BUTTON_DEST[screen.name] || [];
          const hit = rules.find(([r]) => matches(r, text));
          if (hit) await link(inst, hit[1], screen, push);
        } else if (kind === 'Segment' && role === 'organizer') {
          for (const t of textsOf(inst)) {
            const hit = SEGMENT_DEST.find(([k]) => t.characters.trim().startsWith(k));
            if (hit && t.parent && t.parent !== inst) await link(t.parent, hit[1], screen, smart);
          }
        }
      } catch (e) {
        fail('screen ' + screen.name, e);
      }
    }

    // Sign in: the demo account cards open each role's home.
    if (screen.name === 'Sign in (demo)') {
      for (const t of textsOf(screen)) {
        const hit = ROLE_HOME.find(([r]) => r.test(t.characters.trim()));
        if (!hit) continue;
        let card = t.parent;
        while (card && card.parent && card.parent !== screen && card.width < 220) card = card.parent;
        if (card && card !== screen && card.width < 800) await link(card, hit[1], screen, dissolve);
      }
    }
    // Plain frames that look like buttons in the phone ID screen.
    if (screen.name === 'Mobile / Participant digital ID') {
      const qr = screen.findOne((n) => /qr/i.test(n.name) && n.width > 120);
      if (qr) await link(qr, 'Mobile / Scan mode (full screen QR)', screen, smart);
    }
    // Scan mode closes on tap anywhere.
    if (screen.name === 'Mobile / Scan mode (full screen QR)' && !done.has(screen.id)) {
      try {
        await screen.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }]);
        report.links++;
      } catch (e) {
        fail('scan back', e);
      }
    }
  }

  const flow = [
    ['Sign in (demo)', 'Sign in'], ['Organizer / Overview', 'Organizer'], ['Judge / My queue', 'Judge'],
    ['Participant / Home', 'Participant'], ['Coordinator / Overview', 'Coordinator'], ['Public / Event page', 'Public event page'],
    ['Mobile / Participant digital ID', 'Mobile'],
  ];
  try {
    page.flowStartingPoints = flow.filter(([n]) => byName[n]).map(([n, label]) => ({ nodeId: byName[n].id, name: label }));
  } catch (e) {
    fail('flows', e);
  }
}

/* ---------------- run ---------------- */

async function main() {
  const pages = figma.root.children;
  const components = pages.find((p) => p.name === 'Components');
  const screens = pages.find((p) => p.name === 'Screens');
  if (!components || !screens) throw new Error('Open the CoMax Wireframes file first');
  await components.loadAsync();
  await screens.loadAsync();
  figma.notify('Styling CoMax… this takes about a minute', { timeout: 60000 });

  const vars = await tokens();
  const set = await buildIcons(components, vars);
  await cacheMains(components);
  styleComponents(components);
  if (set) swapIcons(components, set, 'public');

  const frames = screenFrames(screens);
  for (const f of frames) await cacheMains(f);
  styleScreens(frames);
  if (set) for (const f of frames) swapIcons(f, set, roleOf(f.name));

  await fixTabItem(components);
  await tidyScreensPage(screens);
  await prototype(screens, frames);

  await figma.setCurrentPageAsync(screens);
  const msg = `Done: ${report.glass} glass surfaces, ${report.buttons} buttons, ${report.icons} icons, ${report.links + report.hotspots} links.` + (report.errors.length ? ` ${report.errors.length} items skipped, see the console.` : '');
  if (report.errors.length) console.warn('CoMax plugin skipped:\n' + report.errors.join('\n'));
  figma.closePlugin(msg);
}

main().catch((e) => figma.closePlugin('Stopped: ' + (e && e.message ? e.message : e)));
