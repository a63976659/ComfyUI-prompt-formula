# ComfyUI-prompt-formula

ComfyUI-prompt-formula provides ready-made prompt formula nodes for ComfyUI. It is mainly written for Chinese users.

> This English README keeps the latest update notes. For the full history and usage details, see [README.md](README.md).

## Update Notes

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

## Technical Docs

See [技术文档/README.md](技术文档/README.md).

## Installation

1. Make sure ComfyUI is installed.
2. Clone this repository into the `custom_nodes` folder:

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/a63976659/ComfyUI-prompt-formula.git
```
