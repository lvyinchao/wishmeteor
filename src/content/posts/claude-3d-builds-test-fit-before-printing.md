---
approved: true
title: "Will a Claude 3D Builds Part Fit? Try a Three-Hole Test"
description: "Two makers got different fits from Claude 3D Builds. A small test strip can tell you which hole size to use before you print a whole desk organizer."
pubDate: 2026-12-24
category: "AI systems"
tags: [claude, 3d-printing, cad, prototyping]
toolRefs: [snugfit, printready3d, the-spool-list-stl-checker-4221ec3a]
sources:
  - { url: "https://claude.com/changelog/design-3d-parts-in-claude", title: "Anthropic • Claude 3D Builds beta announcement", observedAt: "2026-12-24" }
  - { url: "https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds", title: "Claude Help Center • Editing, usage and file formats", observedAt: "2026-12-24" }
  - { url: "https://www.reddit.com/r/BambuLab/comments/1yqs0sg/comment/19uimtra2rdyc/", title: "r/BambuLab • The lift designer reports back after printing", observedAt: "2026-12-24" }
  - { url: "https://www.reddit.com/r/ClaudeCode/comments/1yqggby/comment/19uj2y1penfky/", title: "r/ClaudeCode • A wrapping paper cutter that fit", observedAt: "2026-12-24" }
  - { url: "https://help.prusa3d.com/article/modeling-with-3d-printing-in-mind_164135", title: "Prusa • Designing for fit, orientation and test prints", observedAt: "2026-12-24" }
  - { url: "https://help.prusa3d.com/article/elephant-foot-compensation_114487", title: "Prusa • First-layer expansion and elephant foot compensation", observedAt: "2026-12-24" }
  - { url: "https://compilecad.com/claude-3d-builds", title: "Nabeel Allana at CompileCAD • An examination of the exported geometry", observedAt: "2026-12-24" }
  - { url: "https://github.com/az9713/claude-3d-build-demo/blob/95a3fb5cc6072db58c3e425dc3411b3dda68435d/models/ai-wrist-cuff.step", title: "GitHub • Wrist cuff STEP file at revision 95a3fb5", observedAt: "2026-12-24" }
---

If you want a printed organizer that lets you pull out one marker without lifting the whole rack, ask Claude 3D Builds for three holes first. Print them side by side on a small strip, try the actual marker in each, and carry the winning diameter into the full design. That one decision is hard to make from a rotating preview.

[Anthropic opened the beta on December 21](https://claude.com/changelog/design-3d-parts-in-claude). You can now describe an object, point to a spot you want changed and take the resulting design into a slicer. Within days, two makers had reported how their parts felt when they put them together.

## What happened after the printer stopped

On r/BambuLab, a maker asked Claude for a small hand-cranked lift. The gears had to move a platform roughly two inches and hold it at the chosen height. The first post focused on how Claude worked through the mechanism. The useful detail came later, when someone asked [how the printed pieces fit](https://www.reddit.com/r/BambuLab/comments/1yqs0sg/comment/19uimtra2rdyc/). The maker found them a little loose and said the prompt was deliberately vague about fit.

In a [separate discussion about the same release](https://www.reddit.com/r/ClaudeCode/comments/1yqggby/comment/19uj2y1penfky/), a user who printed a part for a wrapping paper cutter said it went together smoothly and worked. Neither account gives measured clearances for the finished pieces. What both makers could judge by hand was whether the fit suited the job.

For the marker rack, try a one-handed test. You should be able to take the marker out without holding down the rack. If the marker leans far enough to knock against its neighbor, the opening is too large. Those two observations give you a way to reject a design even when every dimension in the preview looks right.

## Turn one measurement into three choices

Suppose you are making an 8 mm thick top plate for a desk organizer. The markers stand on a separate shelf below it. Measure the part of the barrel that actually travels through the plate. Turn the marker between the caliper jaws and measure at several points along that stretch. Check the widest marker in the set, including any seam or label it has to slide past.

Say the largest reading is **12.00 mm**. A hole 12.40 mm across leaves 0.40 mm of total clearance in the drawing. With the marker centered, that is just 0.20 mm on each side. Asking for “0.40 mm clearance” without saying where to measure it could get you a 12.80 mm hole instead.

Here is a worked example for a filament printer. These dimensions are a starting point. We checked the hole spacing and clearance calculations. We have not printed this strip.

> Use Claude 3D Builds to make a flat rectangular strip 60 mm long, 22 mm wide and 8 mm thick. Use the bottom left corner in top view as the origin. Put three circular through-holes on the line y = 11 mm. At x = 10, 30 and 50 mm, set the diameters to 12.20, 12.40 and 12.60 mm respectively. Cut straight through the thickness. Keep the walls vertical and the edges square. Give me a top view and list the finished diameters and center positions.

In the [3D Builds editor](https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds), use **Measure** to check the strip and the 20 mm center spacing. Use **Section** to check that each hole goes all the way through. If the underside is closed or the holes taper, correct that before exporting. The three openings should give you 0.10, 0.20 and 0.30 mm per side on paper.

Open **Build it**, choose your printer and download the 3MF. In the slicer, check the outside length and step through the first and last layers. Print the strip flat using the same material, layer height, orientation and slicer profile you intend to use for the plate. Mark the end with the smallest hole while you can still see which way the strip sits on the bed.

## Read the result before changing the drawing

Let the strip cool. Hold it over an open space so the marker can pass through, then try each hole from both faces. Use the following checks to decide what to change.

- **One hole slides freely and the next is wobbly.** Keep the smaller of those two diameters. Try it again with the widest marker and with the strip resting at the height of the planned shelf.
- **The marker catches only at the face that touched the bed.** Look for a lip around the opening. Prusa documents [how the first layer can spread](https://help.prusa3d.com/article/elephant-foot-compensation_114487). Check that layer in your printer profile and repeat the strip before widening the entire bore.
- **All three bind through the full depth.** Recheck the barrel and the scale of the sliced part. If those agree, try a second strip with a larger range. If all three rattle, move the range down. Change one variable per print.

Suppose the middle hole wins. It is tempting to scale a whole rack with 12.20 mm holes up to 12.40 mm in the slicer. The ratio is about 1.0164. A 200 mm rack would grow to **203.28 mm**, which could cost you the fit inside a drawer. Edit the hole diameter alone and measure the outside again.

A deeper socket needs one more check. If you turn the thin plate into a 40 mm deep holder, print one full-depth socket first. A slight bend in a marker that passed through an 8 mm strip can bind farther down. [Prusa’s design guide](https://help.prusa3d.com/article/modeling-with-3d-printing-in-mind_164135) explains why orientation, material and geometry make a single clearance unreliable across different prints.

## What to save alongside the file

When [CompileCAD examined a wrist cuff made with Claude](https://compilecad.com/claude-3d-builds), the author counted the shapes in a shared STEP export. We repeated that count on the [same public file](https://github.com/az9713/claude-3d-build-demo/blob/95a3fb5cc6072db58c3e425dc3411b3dda68435d/models/ai-wrist-cuff.step) and found 13 solid records and 337 face records. You can reproduce it in a text editor by counting occurrences of `MANIFOLD_SOLID_BREP(` and `ADVANCED_FACE(`. Those counts describe the model. They tell the next person very little about how snugly the designer wanted it to sit on a wrist.

Claude’s [export documentation](https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds) says STEP carries solid geometry without the feature history. Keep a short note with your design so you can change it later. For this organizer, record the largest measured barrel, the chosen diameter, plate thickness, print orientation, material and profile. Add the reason you chose that hole. “The blue marker lifted the rack in the smaller hole” will still mean something when you buy a different brand next month.

## When to skip the chat

If you already know the dimensions and a standard bin or clip will do, check a parametric generator such as [Snugfit](/tool/snugfit) first. For an existing STL, [The Spool List STL Checker](/tool/the-spool-list-stl-checker-4221ec3a) can flag holes in the mesh and check the printer’s build volume. [PrintReady3D](/tool/printready3d) offers a path from a photo or description to a mesh you can inspect before slicing. A file can pass those checks and still grip your marker too tightly.

Claude is most useful when you are still deciding how the pieces should work together. At launch, the beta is available on Pro, Max and Ultra, and [designs consume more of a plan’s allowance](https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds) than ordinary chats. Spend that allowance on the unusual part of the design, such as fitting two rows around a drawer handle. Let a short print and the marker on your desk settle the hole size.
