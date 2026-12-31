# ComfyUI-prompt-formula

[简体中文](README.md) | **English**

[![Bilibili](https://img.shields.io/badge/bilibili-猪的飞行梦-00A1D6?logo=bilibili&logoColor=white)](https://space.bilibili.com/2114638644)

✨ ComfyUI Prompt Formula is an easy prompt input plugin for ComfyUI, made for Chinese users — you can understand it without any translation.

✨ No matter how powerful a model is, it cannot show its real ability without a good prompt. It is like having great inner power but not knowing how to use it — the Prompt Formula plugin is the "martial arts manual" made just for you.

✨ It breaks complex prompt tricks into clear "move nodes", so you can learn the core of talking to AI quickly, like Zhang Wuji learning the Nine Yang Manual. No need to start from zero — apply the formulas, combine the nodes, and you can make your own moves and unlock the model's deeper understanding and creativity.

✨ Whether it is content generation, logical analysis or breaking down complex tasks, a good prompt template is a must-have for creating AI art.

<img width="4958" height="2452" alt="Image prompt formula example" src="https://github.com/user-attachments/assets/5883d566-10c8-40a9-b628-f72c08bae277" />

---

## Contents

- [Installation](#installation)
- [Usage](#usage)
- [Prompt Presets](#prompt-presets)
- [Technical Docs](#technical-docs)
- [Update Notes](#update-notes)
- [Author](#author)
- [License](#license)

---

## Installation

1. Make sure ComfyUI is installed.
2. Clone this repository into the `custom_nodes` folder:

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/a63976659/ComfyUI-prompt-formula.git
```

---

## Usage

1. In the right-click "Add Node" menu, you can find all tool nodes under the "📕提示词公式" category; click a name to add the node to the workspace.
2. In the node library (shortcut n), you can find all tool nodes under the "📕提示词公式" category; drag the node you need into the workspace.
3. Supports 10 prompt history records; older records are cleared automatically when exceeded, so you never need to worry about too many cache files.
4. Supports saving history as presets: in the history and preset manager node, give the preset a name, connect any node and run once, then press shortcut r to refresh and the preset will appear in the Prompt Preset node.
5. You can add, edit or delete presets manually in the `提示词预设` folder; press shortcut r to refresh and you will see the changed preset files.
6. Preset files are txt by default.
7. The Qwen edit nodes work with the Qwen edit workflow.

Video tutorials:

- Node introduction: https://www.bilibili.com/video/BV1nveMzcES4/
- Qwen edit results: https://www.bilibili.com/video/BV1C21wBZEsf/

---

## Prompt Presets

Prompt preset text can be added, edited and deleted directly in the `提示词预设` folder.

<img width="1380" height="528" alt="Preset text" src="https://github.com/user-attachments/assets/39b9396c-27e3-43c3-92c8-30d00578af42" />

---

## Technical Docs

See [技术文档/README.md](技术文档/README.md) for the full technical docs (architecture, how each node works, frontend show/hide and pitfalls, constant reference).

---

## Update Notes

### 20250814

1. Added json support for prompt preset files
2. Improved the loading logic to use less compute
3. Empty input or "None" selections now output nothing
4. Renamed the "Template" folder to `提示词预设` so Chinese users can find it easily
5. Improved node names and added more options

### 20250816

1. Added a "save prompt as preset" node, supporting txt and json 🚫
2. Added several Qwen image prompt formula nodes

<img width="2709" height="1496" alt="Preset text" src="https://github.com/user-attachments/assets/acf84548-7f34-4def-a028-8d5072f341fd" />
<img width="3840" height="1854" alt="Qwen prompt node result" src="https://github.com/user-attachments/assets/df576479-2f1d-417d-8d7a-c856152de5c6" />

### 20250819

1. Video Prompt Formula node: improved camera movement results
2. Added more options for emotion, motion, light source and style

<img width="3528" height="1337" alt="Video prompt formula, improved camera movement" src="https://github.com/user-attachments/assets/23ac5a8f-3c34-4c90-a93d-05143d032b08" />

### 20250826

1. Video Prompt Formula node: removed the weight parameter, added more options such as eye shape and weather, richer options and better output

<img width="2649" height="1680" alt="Wan video prompt generation" src="https://github.com/user-attachments/assets/747b9537-a762-4139-9e1e-f1a431a02607" />

2. Added workflow templates with usage examples

<img width="3422" height="1284" alt="Wan video prompt generation template" src="https://github.com/user-attachments/assets/ee5bc83b-990f-4b50-b3eb-e46556ff6278" />

https://github.com/user-attachments/assets/645b8ce7-7ed1-4660-9c1e-89c5713c0081

### 20250923

1. Added the Random Portrait node. For random results, connect a random seed generator in front; otherwise it only randomizes when parameters change.
2. Added popular examples: image-to-animated-video prompts (use with the Wan image-to-video workflow) and image-to-figure prompts similar to the Nano Banana model.

### 20251002

1. Updated the Poster Generator node with new inputs so posters can contain more information

<img width="544" height="960" alt="ComfyUI_05842_" src="https://github.com/user-attachments/assets/203abcfa-0e09-48a4-9d23-1b8feeff88a7" />

2. Updated the Qwen Image node with default reference content to generate fairy images, as shown below

![ComfyUI_05744_](https://github.com/user-attachments/assets/b3970029-4550-43b5-bb07-a84c2940aef0)

### 20251104

1. Fixed mixed-up file names when the "Prompt Preset" node reads files. Thanks to user luckyu445 for the suggestion.
2. Added the tool node "Merge Prompt Groups" with 50 inputs and several separators (comma, period, slash, newline).

<img width="1950" height="721" alt="image" src="https://github.com/user-attachments/assets/4d515880-dd48-4c8d-8885-e11eac8e7b71" />

3. Added the tool nodes "String Input Swap" and "Image Input Swap" to swap the two inputs.

<img width="570" height="520" alt="String swap" src="https://github.com/user-attachments/assets/0b101b43-c93e-4f7d-bc32-ebaeb695c07c" />
<img width="620" height="716" alt="Image swap" src="https://github.com/user-attachments/assets/a66e7db9-dace-4a6f-ac63-c0603b872357" />

### 20251110

1. Added the Qwen single-image edit prompt formula nodes; each node does a different job.

<img width="1500" height="822" alt="Qwen single-image edit example workflow" src="https://github.com/user-attachments/assets/9135c7f0-82ea-4837-b2cd-bbc044ba9e1d" />

2. Added examples to the workflow templates; refer to the example workflows.

### 20251111

1. Added the Extract Video Last Frame node: input a video frame sequence, output the last frame.
2. Improved Qwen edit preset content for more reasonable output.
3. Added the Check and Output Preview Image node: connect the prompt (any text) to the first input, enter the trigger word as the target text, and it outputs the matched preview image.
4. Added the core of the Batch Check and Output Same-name Images node, similar to the Check and Output Preview Image node.

About the Batch Check and Output Same-name Images node:

1. Smart file name matching
2. Suffix ignored: the target text does not need the image file extension
3. Flexible matching: supports several separator patterns
4. Base name extraction: automatically extracts the base file name from the target text
5. Dynamic image lookup
6. Directory search: recursively finds matching images in the given directory
7. Multiple formats: supports jpg, png, bmp, tiff, webp and other common formats
8. Live feedback: shows detailed lookup and loading status.

### 20251117

1. 🚫 Removed history-related features; ComfyUI already keeps workflow history, so manual records are not needed.
2. Fixed conflicting lens options.
3. 📕 Changed the plugin icon to a bright red for easier finding.

### 20251121

1. Improved the "Prompt Preset" node: you can preview the loaded file content directly on the node and copy it. (When a preset is selected, the node title follows it.) ✅
2. The preview box of the `提示词预设` node is now centered and resizable. ✅ Thanks to QQ user 308696697 for the suggestion; this node was changed at their request.
3. Fixed some loading errors.

<img width="600" height="500" alt="On" src="https://github.com/user-attachments/assets/16294c46-559f-4771-b4bb-90c59d9d0ad9" />

### 20251129

🎬 Big image-to-video update!

1. Added the `Video Camera Prompt` and `Video First/Last Frame Transition` nodes for image-to-video and first/last frame videos. ✅
2. The `Video First/Last Frame Transition` node: first and last frame descriptions are optional.
3. Added the `Video Motion Prompt` node to add motion effects to image-to-video. ✅
4. Over 120 presets, all adjustable by hand.
5. Too strong to explain — test it yourself.

https://github.com/user-attachments/assets/58632a87-b7fd-483f-b69e-474f757f27ba

### 20251205

1. Improved the "Video First/Last Frame Transition" node
2. Added the "Video First/Last Frame Transition Enhanced" node
3. Foreground occlusion transitions are easier to achieve.

<img width="600" height="400" alt="Foreground occlusion example" src="https://github.com/user-attachments/assets/7231425a-a088-46af-9281-d51a8146b680" />

Foreground occlusion transition: see the example above. It automatically extracts words from the last frame description as the foreground occluder.

Prompt tip: words like 一个、一座、一只 are used to automatically extract the following content; separate with punctuation to avoid extracting too much.

⚠️ Note: the plugin is very powerful; a paid version may come in the future. I need to make a living too — thanks for understanding.

### 20251231

1. Added the "Video Motion with Camera" node, so the subject and camera move together for smoother shots.
2. Added the "Wan25 Image to Video" node for use with API nodes. Wan 2.5 adds audio, so the prompt can control audio requirements in detail.
3. Added the "Wan26 Image to Video" node, a prompt formula for Wan 2.6's new character interaction; the Wan 2.5 node can also be used on Wan 2.6 as a basic image-to-video node.
4. Added the "Wan26 Multi-shot" node, a prompt formula for Wan 2.6's new shot switching; works with or without references. References recommended!

### 20260101

1. Increased the duration slider of all nodes from 10s to 15s and changed the step to 1s, making it easier to adjust.
2. Reordered the widgets of the "Video Motion with Camera" node so related features sit together.
3. Improved the "Wan26 Multi-shot" node: the shot count is controlled by a slider, easy to understand at a glance.

### 20260202

1. `Resize Image or Mask`
   One input supports two kinds of input, image (IMAGE) and mask (MASK); whatever goes in comes out, no separate nodes needed.
   Dynamic UI, rich modes, all in one place.
   Based on the official "Resize Image/Mask" node; the official node cannot be fully translated to Chinese, so this one was added for convenience.
2. `Preview Image or Mask`
   Pairs with the node above; it automatically converts and previews whether the input is an image or a mask.
3. `Batch Check and Output Same-name Images` (improved)
   Removed the old "max 3 images" limit; now it loads all matches and merges them into one batch.
   The node uses the first image as the base size and resizes all following images to match, so merging always succeeds.
4. Removed the `Empty Image Guard` node; in ComfyUI a connected wire must carry data, so the node's purpose no longer holds.

<img width="543" height="500" alt="524dc8d0-98d6-43b6-9ae0-0bcc0a3e6ba8" src="https://github.com/user-attachments/assets/1104caee-d367-4ffa-8157-606a3531bb6e" />

### 20260205

**1. Image loading and batch processing nodes improved**

Batch Output Same-name Images (formerly: Batch Check and Output Same-name Images)
- **Automatic matching**: no need to type the "target text" anymore. The node now scans all images in the given folder and compares file names with the input "text content" in real time.
- **Smart prefix matching**: supports truncated matching. If a file name contains brackets, dashes, underscores, spaces or Chinese/English punctuation (e.g. `apple_01.png` or `apple(2).jpg`), the node takes the part before the first symbol (`apple`) as the keyword.
- **Multiple separators**: supports `, . / \ | 。 ， 、` and other Chinese/English separators between names.
- **Auto alignment to avoid errors**: if matched images have different sizes, the node resizes them to the first image's size, so batch merging never fails on shape mismatch.

Check and Output Loaded Images
- **Full content matching**: no longer limited to simple keyword comparison. It searches for the file name keyword directly inside continuous text, and still finds it with no spaces or separators.

**2. Video and time nodes improved**

Extract Video Frame (formerly: Extract Video Last Frame)
- **Flexible switching**: added a "Select Frame" widget to switch between "First Frame" and "Last Frame". Useful for using the first frame as a repaint reference or the last frame for continuity checks.

Get Current Time
- **Simplified outputs**: removed the dedicated "Excel format" output. The node now outputs standard second-level text (YYYY-MM-DD HH:MM:SS), easier to connect to write nodes.

**3. Core tool node: Crop node**

Image Crop node (JavaScript stability fix)
- **Fixed disappearing UI**: for widgets that could flash and vanish on Win10, improved the Canvas coordinate math. Rounding coordinates (`Math.floor`) and adding a height-adaptive debounce stop the render loop that moved widgets around.
- **Better interaction**: kept click-to-center, red box dragging and 16-multiple auto alignment, and ensured widgets stay clickable and visible at any display scaling.

**4. Node descriptions and standardization**

- **Built-in usage notes**: added detailed `DESCRIPTION` to all tool nodes (such as `String Input Swap`, `Merge Prompt Groups`). Hover the node in ComfyUI to see its features and how to use it.
- **Class names and registration in sync**: updated `__init__.py` so renamed nodes (such as `Extract Video Frame`, `Batch Output Same-name Images`) are recognized and loaded correctly, avoiding "Redefined node" or missing nodes.

<img width="700" height="700" alt="image" src="https://github.com/user-attachments/assets/5ba70c61-6b8b-4b3a-8646-7b4d7aa61b33" />

### 20260207

1. Added the `🎵 ACE-Step 1.5 Music Prompt` node and the `🎹 ACE-Step 1.5 Advanced Genre Fusion` node.
2. Provided default lyrics for reference.

### 20260208

1. Renamed the `🎵 ACE-Step 1.5 Music Prompt` node to `🎵 ACE-Step 1.5 Music Prompt (Manual)` for custom input.
2. Added the `🎵 ACE-Step 1.5 Music Prompt (Preset)` node with preset styles; widgets follow the preset and can still be adjusted freely.
3. Improved the `🎹 ACE-Step 1.5 Advanced Genre Fusion` node.
4. Added tips to node descriptions.

<img width="1502" height="1602" alt="image" src="https://github.com/user-attachments/assets/629fdc3e-fc1b-437b-84c4-10be071a2b13" />

### 20260312

1. Improved the `Image Crop` node look and added 3x3 grid alignment.
2. Added the `🖼️ Image and Mask Preview` node to quickly edit and output masks, and to preview an image with a mask; improved editing.

<img width="1179" height="839" alt="Image Crop node and Image and Mask Preview node" src="https://github.com/user-attachments/assets/29b39083-9ec9-4b34-b069-c0746534460b" />

### 20260313

Improved the `🖼️ Image and Mask Preview` node and its description.

1. Node preview: preview the image and mask, or either one.
2. Mask editing: edit the image mask.
3. Dual broken-wire cache: after disconnecting inputs, cached data is still usable.
4. Image-mask blending: overlay the mask color on the original image for ComfyUI workflow calculation.

### 20260806

🎬 Added the MiniMax H3 prompt formula series (category: `📕提示词公式/MiniMax H3`). For the MiniMax H3 general omni-modal video model (4~15s, 24FPS, native stereo audio), prompts are assembled automatically in the official four-part structure [Reference Material Notes] [Core Idea] [Scene Process Description] [Overall Requirements]. Works with MiniMax API nodes (model name MiniMax-H3).

1. Added `🎬 MiniMax H3 Text to Video Formula`: text-only video prompts.
2. Added `🎬 MiniMax H3 First/Last Frame Formula`: first/last frame image-to-video (images passed as first_frame / last_frame).
3. Added `🎬 MiniMax H3 Image to Video Formula`: single-image image-to-video (image passed as first_frame, aspect ratio follows the image).
4. Added `🎬 MiniMax H3 All-round Reference Formula`: auto-generates @imageN/@videoN/@audioN reference format with reference rule constraints.
5. Added `🎬 MiniMax H3 Audio-Video Multi-shot Formula`: uses H3 native multi-shot modeling and audio-video sync; each shot can have its own sound, outputs a shot table.
6. The visual style dropdown has 38 professional film terms (film texture, cinematic language, lighting mood, print/graphic, animation art, etc.); selecting one expands into a professional description in the prompt.
7. Sound design / extra requirements widgets have built-in examples, and node descriptions (hover) include a detailed fill-in guide.
8. In the multi-shot node, the number of shot widgets follows the shot count slider; unused shot widgets hide automatically.
9. Added `🎬 MiniMax H3 Video Edit Formula`: tell the model what to change and what to keep, so edits are more accurate.

### 20260812

1. `🎬 MiniMax H3 Text to Video Formula`: background music adds the "auto-match to story and picture" option, letting the model pick suitable music.
2. `🎬 MiniMax H3 Text to Video Formula`: added transition type and transition duration options, same choices as the "Video First/Last Frame Transition" node.
3. `🎬 MiniMax H3 First/Last Frame Formula`: also added the background music auto-match option, transition type and duration options.
4. `🎬 MiniMax H3 Image to Video Formula`: background music adds the auto-match option.
5. `🎬 MiniMax H3 All-round Reference Formula`: background music adds the auto-match option.
6. `🎬 MiniMax H3 All-round Reference Formula`: core idea and scene process description are now single-line inputs, cleaner to fill in.
7. `🎬 MiniMax H3 All-round Reference Formula`: unused reference material widgets not only turn off, but also hide and shrink the node height.

### 20260813

1. `🎬 MiniMax H3 Audio-Video Multi-shot Formula`: shot limit raised to 50; unused shot widgets hide automatically and shrink the node height.
2. `🎬 MiniMax H3 Audio-Video Multi-shot Formula`: shot start and end times use sliders, min 0s, max 100s, step 0.5s.
3. `🎬 MiniMax H3 Audio-Video Multi-shot Formula`: total video duration can now go up to 100s.
4. `🎬 MiniMax H3 Video Edit Formula`: background music adds the auto-match option.
5. `🎬 MiniMax H3 Text to Video Formula`, `First/Last Frame Formula`, `Image to Video Formula`, `All-round Reference Formula`: video duration can now go up to 30s.
6. `🎬 MiniMax H3 All-round Reference Formula`: default values of image, video and audio count sliders are all 1.
7. All MiniMax H3 nodes with a background music option now default to "auto-match to story and picture".
8. Startup logs are much shorter and cleaner.
9. `🎬 MiniMax H3 Audio-Video Multi-shot Formula` and `All-round Reference Formula`: widget show/hide is smoother when dragging count sliders.
10. Renamed the frontend extension of the music prompt nodes to avoid conflicts with other plugins.
11. Added a set of technical docs (docs folder) for developers who want to know how the plugin works.

### 20260814

1. `🎬 MiniMax H3 Audio-Video Multi-shot Formula`: shot start and end time sliders both step by 0.5s, no more 0.1s tiny steps when fine-tuning.

### 20261225

1. Added the tool node `📝 Multi-line Text Output` (category: `📕提示词公式/工具节点`). Input multiple lines of text; each run outputs one line, with sequential output (loops after the last line) and random output, and a configurable start line; outputs the current line text, current line number and total lines.
2. Shows non-editable line numbers on the left of the input box (blank lines are skipped), and total lines below in real time.

### 20261226

1. Improved the `📝 Multi-line Text Output` node: only renders line numbers in the visible area, wrapped long lines align automatically; very large text is processed in async chunks with a progress bar on the node; unfocused large text uses a lightweight preview layer (click to edit), so switching workflows/adding nodes/zooming no longer lags; after sequential output the "Start Line" updates to the next line automatically, the text scrolls so the previous output line is on top and the current line is second, with the previous line number in green and the current in blue, and the current line number shows in the status bar; processing pauses when switching pages or locking the screen and resumes automatically on return.

### 20261231

1. Added the "Save Image (Layers)" node under `📕提示词公式/图像处理`. You can see the image result directly on the node.
2. You can add your own images or text on top of the input image. Text and image layers can be resized, moved, made transparent, shown or hidden, reordered, or removed. When there are several images, use the left and right arrows to switch between them and edit each one.
3. Text and image layers can both have an outline. The outline width and color can be changed. Text can also use fonts already installed on your computer.
4. A normal run only saves the original image to your computer. The output on the right side of the node is the combined image.
5. Clicking "Merge Output" saves one more image using the latest saved image and the current settings. It does not run the whole flow again. The new file goes into the same folder as the original, keeps the same name, and uses the next number.
6. Fixed the "Multi-line Text Output" node getting stuck at 97% while handling a large amount of text.
7. Added chapter 11 to the technical docs to explain this new node.
8. Several image nodes now run faster and use less memory: wide outlines on "Save Image (Layers)" no longer lag and fonts are not reloaded again and again; "Image Crop" only processes the part being cropped and re-crops automatically when a same-named image is replaced; "Resize Image or Mask" no longer resizes again when the size already matches; "Preview Image or Mask" and "Image and Mask Preview" preview faster and save preview images faster.
9. Fixed the "Resize Image or Mask" input disappearing and the "Merge Prompt Groups" node missing an input or skipping a number (on the new ComfyUI interface).
10. Fixed the "Agent Dialog Preset" preset preview and manual input boxes not resizing with the node. They now stretch when you resize the node.
11. "Save Image (Layers)": font selection now switches with the left and right arrows (the same way as the built-in dropdown); "Outline" and "Font Size" are shown side by side on one row; "Input Image (Base)" is always shown at the bottom of the layer list.
12. Fixed the "Wan26 Image to Video", "Wan26 Multi-shot", "Video Transition" series and "H3" series nodes, where related settings did not update and errors appeared after changing options on the new ComfyUI interface.
13. The "Prompt Preset" and "Agent Dialog Preset" nodes now pick up changes to preset files automatically, without restarting or reselecting. Removed old code that is no longer used.
14. Reorganized the node categories: added two new groups, `📕提示词公式/预设` and `📕提示词公式/图像处理`. "Prompt Preset" and "Agent Dialog Preset" are now under "预设"; "Image Crop", "Resize Image or Mask", "Preview Image or Mask", "Image and Mask Preview" and "Save Image (Layers)" are now under "图像处理"; "Video Prompt Formula", "Image Prompt Formula" and "Random Portrait Prompt" are now under "通用".
15. The "Current Line Number" and "Total Lines" outputs of the "Multi-line Text Output" node are now text, so they can connect directly to anything that needs text. With no content they output 0.
16. Fixed the "Prompt Preset", "Agent Dialog Preset" and "Video Transition" series nodes, which could fail to load or throw errors on the new ComfyUI interface.

---

## Author

- BiliBili: 猪的飞行梦
- QQ group: 202018000
- If you like this plugin, please support the author

![WeChat QR](https://github.com/user-attachments/assets/b6ae0001-a39f-41b4-af9d-fbefe9d30cd0)

---

## License

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
