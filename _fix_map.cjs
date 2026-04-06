const fs = require("fs");
const path = "resources/js/pages/MapPage.jsx";
let content = fs.readFileSync(path, "utf8");
let applied = [];

const originalLength = content.length;

// Fix 1: Replace legend button emoji span with Layers component
const beforeFix1 = content.length;
content = content.replace(
  /<span className="text-base leading-none">[^<]*<\/span>/,
  '<Layers size={14} className="text-gray-600 flex-shrink-0" />'
);
console.log("Fix 1 (legend icon):", content.length !== beforeFix1 ? "APPLIED" : "SKIPPED");

// Fix 2: Replace ▲ chars in the collapse toggle arrow (in legend categories)
// The display char â–² is stored in file as mojibake of U+25B2 (▲)
// Find the pattern of collapse arrow in both category headers and toggle button
const arrowPattern = />[\u00e2\u2013\u00b2]<\/span>/g;
const beforeFix2 = content.length;
content = content.replace(arrowPattern, ">&#9650;</span>");
const arrowMatches = (originalContent => {
  return (originalContent.match(arrowPattern) || []).length;
})(content);
console.log("Fix 2 (arrows): patterns found after fix:", (content.match(/>&#9650;<\/span>/g) || []).length);

// Find the special entries block to replace with dynamic version
const specialIdx = content.indexOf('                {/* Special entries */}');
console.log("Special entries block found:", specialIdx >= 0 ? "YES at " + specialIdx : "NO");

if (specialIdx >= 0) {
  // Find the end of the closing div  
  const searchStart = specialIdx;
  // The block ends with </div> + newline after the last </div>
  // It's nested 3 levels: outer div > two inner divs
  let depth = 0;
  let inBlock = false;
  let blockStart = specialIdx;
  let blockEnd = -1;
  
  // Find the `{/* Special entries */}` comment to the end of the inner div
  // Actually it's structured as:
  // {/* Special entries */}
  // <div className="border-t...">\n  ...\n</div>
  const endMarker = '                </div>\n              </div>\n            )}\n          </div>';
  const endIdx = content.indexOf(endMarker, specialIdx);
  console.log("End marker found:", endIdx >= 0 ? "YES" : "NO");
}

// Also check if the "Special entries - only if" block already exists (from earlier fix attempt)
const alreadyFixed = content.indexOf('Special entries - only shown when projects/buildings');
console.log("Special entries already fixed:", alreadyFixed >= 0 ? "YES" : "NO");

fs.writeFileSync(path, content, "utf8");
console.log("Done. File size:", content.length);
