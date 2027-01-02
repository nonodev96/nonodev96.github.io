import type { Guides_t } from './guides';

export const GUIDES_EN: Guides_t = {
  pomodoro: {
    steps: [
      'Write down today’s tasks and how many pomodoros you think each will take.',
      'Pick one and start: 25 minutes of focus and a 5-minute break.',
      'Every four pomodoros you get a long break, of 15 minutes.'
    ],
    faq: [
      [
        'What is the Pomodoro technique?',
        'A way of splitting work into short blocks with breaks in between. During a block you attend to one task only; whatever comes up is noted for later.'
      ],
      [
        'Can I change the times?',
        'Yes. In the settings you choose the length of each phase, from 1 to 180 minutes, and how many pomodoros come before a long break.'
      ],
      [
        'Where is my history stored?',
        'Only in this browser. You can download it as CSV from the report; if you clear your browser data, it is lost.'
      ]
    ]
  },
  qr: {
    steps: [
      'Choose whether the code holds a link or text, or the details of a WiFi network.',
      'Type the content and, if you like, change the colours and the error correction.',
      'Try it with your phone’s camera and download it as SVG or PNG.'
    ],
    faq: [
      [
        'Does the QR code expire?',
        'No. The content is inside the drawing itself, with no shorteners or servers involved. A link works for as long as the page it points to exists.'
      ],
      [
        'SVG or PNG?',
        'SVG for print, because it scales without losing sharpness. PNG, about 1024 px, for documents, websites and messages.'
      ],
      [
        'Which error correction should I use?',
        'Medium is nearly always enough. Raise it if you will print the code somewhere it may get dirty or scratched; in exchange, the drawing is denser.'
      ]
    ]
  },
  password: {
    steps: [
      'Choose the length, from 8 to 64 characters.',
      'Tick the characters accepted by the site where you will use it.',
      'Copy it and save it in a password manager.'
    ],
    faq: [
      [
        'What are bits of entropy?',
        'They measure how many combinations someone would have to try to guess it: each bit doubles them. Here, below 60 bits counts as weak and 90 or more as strong.'
      ],
      [
        'Is longer better than adding symbols?',
        'Yes. More characters add more than symbols do, although many sites require at least one symbol.'
      ],
      [
        'Is it safe to generate it on a website?',
        'This one is created on your device with the browser’s cryptographic generator, and it is neither stored nor sent.'
      ]
    ]
  },
  contrast: {
    steps: [
      'Type or pick the text colour and the background colour.',
      'Check the contrast ratio and which levels it meets.',
      'If it falls short, darken one of them or lighten the other until it passes.'
    ],
    faq: [
      [
        'How much contrast do I need?',
        'For WCAG 2.2 level AA, 4.5:1 for normal text and 3:1 for large text, icons and controls. For AAA, 7:1 and 4.5:1.'
      ],
      [
        'What counts as large text?',
        'Text of 24 px or more, or 18.66 px or more if it is bold.'
      ],
      [
        'Is meeting the contrast enough?',
        'No. Information must not depend on colour alone either: an error, for example, also needs a text or an icon.'
      ]
    ]
  },
  encoder: {
    steps: [
      'Choose the algorithm: number bases, web formats, classic ciphers or hashes.',
      'Type or paste the text; the result appears straight away.',
      'To undo it, switch to “Decode” or use the result as input.'
    ],
    faq: [
      [
        'Does Base64 encrypt the text?',
        'No. It only writes it with other characters so that it travels well through email, URLs or JSON. Anyone can decode it.'
      ],
      [
        'Can a hash be undone?',
        'No. SHA-256 or MD5 give a fingerprint of the text that lets you check it has not changed, but the original cannot be recovered from it.'
      ],
      [
        'Are MD5 and SHA-1 secure?',
        'Not any more: two contents with the same fingerprint can be crafted. They are fine for spotting copy errors; for anything else, use SHA-256.'
      ]
    ]
  },
  pdf: {
    steps: [
      'Choose the task: organise, convert, edit or protect the document.',
      'Open the file or drag it onto the page.',
      'Download the result, or carry on with it in another task without opening it again.'
    ],
    faq: [
      [
        'Is there a limit on size or number of files?',
        'There is no fixed one: it depends on your device’s memory. On a phone, a PDF with hundreds of pages may be slow.'
      ],
      [
        'Does it work with protected PDFs?',
        'No. If the document has a password or permissions, remove them first with the program that created it.'
      ],
      [
        'Can I change the text already in the PDF?',
        'Not directly. You can write on top, add images or redact an area, but not rewrite an existing paragraph.'
      ]
    ]
  },
  image: {
    steps: [
      'Choose the task and open one image or several: you can paste them too.',
      'Adjust the options while comparing before and after.',
      'Download the result, as a ZIP if there are several, or carry on with another task.'
    ],
    faq: [
      [
        'Which formats does it support?',
        'It opens JPG, PNG, WebP, AVIF, HEIC, GIF and SVG, and saves as JPG, PNG, WebP or AVIF. Only the first frame of an animation is kept.'
      ],
      [
        'Can I repeat the same settings another day?',
        'Yes. Save them as a preset with a name: they stay in this browser.'
      ],
      [
        'What happens to the photo’s location?',
        'It is removed on saving, along with the rest of the hidden data, in every task.'
      ]
    ]
  },
  video: {
    steps: [
      'Pick the task and open a video from your device.',
      'Mark the section or the moment on the strip of frames.',
      'Download the result, or take the trimmed or silent video on to another task.'
    ],
    faq: [
      [
        'Which formats does it support?',
        'MP4, MOV, WebM and MKV. MP4 files with H.264, the most common ones, work in every current browser. If your browser cannot read a video, such as the HEVC ones from some phones, or it has another format, such as AVI, you can download FFmpeg (12 MB) from the page itself.'
      ],
      [
        'Is there a size limit?',
        'There is no fixed one, but the result is prepared in the memory of your device. For videos over 1 GB, use a computer and short sections.'
      ],
      [
        'Is my video uploaded anywhere?',
        'No. Your browser processes it, and it also works offline once you have used the tool.'
      ]
    ]
  },
  'pdf-merge': {
    steps: [
      'Add the PDFs and images you want to join.',
      'Drag the pages into order and delete the ones you do not need.',
      'Download the document, complete or with the selected pages only.'
    ],
    faq: [
      [
        'Can I mix PDFs with photos?',
        'Yes. Each JPG, PNG or WebP image becomes a page with its own proportions.'
      ],
      [
        'Are forms kept?',
        'Those of the first PDF that has a form and whose pages you all include. The others become fixed content, with whatever was filled in.'
      ]
    ]
  },
  'pdf-split': {
    steps: [
      'Open the PDF.',
      'Choose one file every so many pages, or split by ranges.',
      'Download the ZIP with all the documents.'
    ],
    faq: [
      [
        'How do I write the ranges?',
        'Separated by commas: “1-3, 5, 8-” creates three files, with pages 1 to 3, page 5, and from page 8 to the end.'
      ],
      [
        'What if I only want a few pages?',
        'Select them in the thumbnails and download only the selected ones: you get them together in a single PDF.'
      ]
    ]
  },
  'pdf-organize': {
    steps: [
      'Open the PDF and look at the thumbnails of all its pages.',
      'Drag them into place, or move them with the arrows on each one.',
      'Delete the ones you do not need, add others and download the result.'
    ],
    faq: [
      [
        'What is the blank page for?',
        'To make a chapter start on the right-hand side when printing double-sided, or to leave room for notes.'
      ],
      [
        'Is anything left of the pages I delete?',
        'No. The new file is built only from the pages you keep.'
      ]
    ]
  },
  'pdf-rotate': {
    steps: [
      'Open the PDF.',
      'Rotate all pages at once, or select only the ones that are wrong.',
      'Download the document: the rotation is saved.'
    ],
    faq: [
      [
        'Why didn’t my reader save the rotation?',
        'Many programs only rotate the view while you read. Here the page orientation changes inside the file, so it looks right in any reader.'
      ],
      [
        'Is any quality lost?',
        'No. Only the orientation changes: text is still text and images are not compressed again.'
      ]
    ]
  },
  'pdf-images': {
    steps: [
      'Choose the photos or screenshots, in JPG, PNG or WebP.',
      'Drag them into order and rotate the ones that need it.',
      'Download the PDF, with one image per page.'
    ],
    faq: [
      [
        'What size are the pages?',
        'Each one matches the proportions of its image, with the long side of an A4. There are no white margins.'
      ],
      [
        'Is it useful for sending scanned documents?',
        'Yes, to join the photos of a document in a single file. The text is still an image: it cannot be searched or copied.'
      ]
    ]
  },
  'pdf-export': {
    steps: [
      'Open the PDF.',
      'Choose JPG or PNG and the resolution.',
      'Download the images, one per page.'
    ],
    faq: [
      [
        'JPG or PNG?',
        'JPG for pages with photos, because it takes less space. PNG for text, tables and drawings, which come out sharper.'
      ],
      [
        'Which resolution should I choose?',
        '96 dpi to view it on screen, 150 dpi to share it and read it comfortably, and 300 dpi to print it.'
      ]
    ]
  },
  'pdf-text': {
    steps: [
      'Open the PDF.',
      'Press the text button to extract it.',
      'You get a .txt file that opens in any editor.'
    ],
    faq: [
      [
        'Why is there no text?',
        'Because the document is scanned and its pages are photos. You would need a text recognition program (OCR), which this tool does not include.'
      ],
      [
        'Is the formatting kept?',
        'No: a .txt file only stores the words. Tables and columns may come out in a different order.'
      ]
    ]
  },
  'pdf-edit': {
    steps: [
      'Open the PDF and go to the page you want to change.',
      'Choose to add text or an image and click where you want it.',
      'Change its size and colour, move it into place and download the file.'
    ],
    faq: [
      [
        'Can I delete text from the original?',
        'Not here: content is only added on top. To really remove something, use the PDF redaction task.'
      ],
      [
        'Does it support accents and other alphabets?',
        'Yes: accents, Greek and Cyrillic. If a character cannot be written, it warns you before downloading.'
      ]
    ]
  },
  'pdf-forms': {
    steps: [
      'Open the PDF form.',
      'Fill in the fields on the page itself.',
      'Decide whether to lock the answers and download it.'
    ],
    faq: [
      [
        'What does locking the form mean?',
        'The answers become part of the page and can no longer be changed. Leave it unlocked if someone else has to complete it.'
      ],
      [
        'What if the PDF has no fields?',
        'It is a form meant to be printed. Use the task that adds text and images to write on each line.'
      ]
    ]
  },
  'pdf-sign': {
    steps: [
      'Open the document and go to the signature page.',
      'Draw your signature with the mouse or your finger, or upload an image.',
      'Place it, adjust its size and download the PDF.'
    ],
    faq: [
      [
        'Is it legally valid?',
        'It is a picture of your signature, not a certificate-based electronic signature. It may be enough for a simple agreement, but official procedures usually ask for a digital certificate.'
      ],
      [
        'How do I get a clean signature?',
        'Sign on white paper, take a photo and remove its background with the image editor. Save it as PNG and upload it here.'
      ]
    ]
  },
  'pdf-numbers': {
    steps: [
      'Open the PDF.',
      'Choose the position and the format, with or without the total number of pages.',
      'Set the first number and download the document.'
    ],
    faq: [
      [
        'How do I leave the cover without a number?',
        'Set the number of unnumbered pages at the start to 1. If there is also a table of contents, count its pages.'
      ],
      [
        'Can I number a PDF that continues another?',
        'Yes: change the first number. If the previous document ends on page 24, start at 25.'
      ]
    ]
  },
  'pdf-watermark': {
    steps: [
      'Open the PDF.',
      'Type the text, for example “DRAFT” or “CONFIDENTIAL”.',
      'Adjust the size, colour and opacity, and download the result.'
    ],
    faq: [
      [
        'Which opacity works best?',
        'A low one: the mark should be visible without getting in the way of reading. Check it on a page with a lot of text.'
      ],
      [
        'Does it stop people copying the document?',
        'No. It tells people about its status or origin, but the text can still be selected and the mark can be removed with an editor.'
      ]
    ]
  },
  'pdf-crop': {
    steps: [
      'Open the PDF.',
      'Draw the area you want to keep, or type the margins in millimetres.',
      'Apply it to every page or just that one, and download it.'
    ],
    faq: [
      [
        'Does the cropped part disappear from the file?',
        'No: it is hidden and can be recovered. If there is private data outside the crop, remove it with the PDF redaction task.'
      ],
      [
        'Why crop a PDF?',
        'Mostly to read on a phone or tablet without wide margins, or to remove the edges of a scan.'
      ]
    ]
  },
  'pdf-redact': {
    steps: [
      'Open the PDF.',
      'Draw a rectangle over each piece of data you want to remove, on every page where it appears.',
      'Download the redacted file and check it before sending it.'
    ],
    faq: [
      [
        'How is it different from drawing a black rectangle?',
        'A rectangle drawn on top leaves the text underneath, where it can be copied. Here the page becomes an image and the data no longer exists in the file.'
      ],
      [
        'Why can’t I select the text any more?',
        'Because pages with marked areas become images. The others keep their text.'
      ]
    ]
  },
  'pdf-metadata': {
    steps: [
      'Open the PDF and see what data it stores.',
      'Change whatever you want or clear it all.',
      'Download the file with the new data.'
    ],
    faq: [
      [
        'What data does a PDF carry?',
        'The title, the author, the program that made it and the creation and modification dates. They are usually added automatically, sometimes with your user name.'
      ],
      [
        'What is the title for?',
        'Many readers show it in the tab, and search engines often do too. A clear one helps more than “Document1”.'
      ]
    ]
  },
  'image-crop': {
    steps: [
      'Open the image.',
      'Move the box, or choose a ratio or a social media size.',
      'Download it with the dimensions shown on screen.'
    ],
    faq: [
      [
        'Which ratio should I use?',
        '1:1 for profile photos, 4:5 for portrait posts, 16:9 for video and presentations, and 9:16 for stories.'
      ],
      [
        'Can I remove white borders without measuring?',
        'Yes. The option to trim empty margins finds where the content starts and adjusts the crop in each image.'
      ]
    ]
  },
  'image-rotate': {
    steps: [
      'Open one photo or several.',
      'Turn them left or right, flip them or straighten the horizon.',
      'Download the result.'
    ],
    faq: [
      [
        'Why does my photo appear sideways on other sites?',
        'Phones store the orientation as separate data that some programs do not read. When you save it here, the pixels are already in position.'
      ],
      [
        'Why is it cropped when I straighten it?',
        'Tilting the photo would leave empty corners. Just enough is cut so that they do not show.'
      ]
    ]
  },
  'image-resize': {
    steps: [
      'Open one image or several.',
      'Type the width or height in pixels, or choose a percentage.',
      'Check the new dimensions and download them.'
    ],
    faq: [
      [
        'What size do I need for a website?',
        'The width at which it will be shown, or twice that if you want it sharp on high-density screens. Anything larger only makes it slower.'
      ],
      [
        'Can I enlarge a small image?',
        'Yes, up to 200% or to the dimensions you type, but it gains no detail and will look softer.'
      ]
    ]
  },
  'image-convert': {
    steps: [
      'Open the images, including HEIC files from an iPhone.',
      'Choose the format and lower the quality until you notice the difference.',
      'See how much they take up before and after, and download them.'
    ],
    faq: [
      [
        'Which format should I choose?',
        'JPG if it has to open anywhere, WebP or AVIF for websites because they are smaller, and PNG for screenshots, logos and transparency.'
      ],
      [
        'What is a good quality?',
        'Between 75 and 85 the difference is barely visible in photos. Compare before and after in areas with text or sharp edges.'
      ],
      [
        'How do I make a PNG smaller?',
        'Lower its number of colours. In screenshots and drawings it usually saves a lot without being noticeable.'
      ]
    ]
  },
  'image-adjust': {
    steps: [
      'Open one photo or several.',
      'Move the brightness, contrast and saturation, or turn it black and white.',
      'Compare before and after, and download it.'
    ],
    faq: [
      [
        'Where do I start with a dark photo?',
        'Raise the brightness first and then the contrast a little, so it does not look washed out. Saturation comes last, and in moderation.'
      ],
      [
        'Can I give several photos the same look?',
        'Yes: apply the same settings to all of them, or save a preset for another day.'
      ]
    ]
  },
  'image-background': {
    steps: [
      'Open the photo.',
      'Press the button to remove the background: the first time it downloads the model, about 5 MB.',
      'Leave it transparent or choose a colour, and download it.'
    ],
    faq: [
      [
        'Which photos work best?',
        'A person, an animal or an object that stands out from the background and is well lit. Fine hair and glass are the hardest.'
      ],
      [
        'Which format should I save it in?',
        'PNG, WebP and AVIF keep transparency. JPG does not support it: the background would turn white.'
      ]
    ]
  },
  'image-text': {
    steps: [
      'Open one photo or several.',
      'Add a text or your logo and place it where you want.',
      'Adjust the size, angle and opacity, and download them.'
    ],
    faq: [
      [
        'How do I make a watermark that is hard to remove?',
        'Repeat it across the whole image, with low opacity and a slight angle. In a corner, cropping is enough to remove it.'
      ],
      [
        'Can I mark all my photos at once?',
        'Yes. Open them together, keep the same settings for all of them and download them as a ZIP.'
      ]
    ]
  },
  'image-hide': {
    steps: [
      'Open the photo.',
      'Draw a box over each face, number plate or piece of data.',
      'Choose whether to pixelate or cover it, and download it.'
    ],
    faq: [
      [
        'Pixelate or cover?',
        'Pixelating is more discreet on faces. For text and numbers, cover them: they can sometimes be guessed even when pixelated.'
      ],
      [
        'Can what I cover be recovered?',
        'No. The image is saved with the pixels already changed, with no layers or copy of the original.'
      ]
    ]
  },
  'image-metadata': {
    steps: [
      'Open the photos, including HEIC files.',
      'See what they store: place, date, camera, program or author.',
      'Download them without that data.'
    ],
    faq: [
      [
        'What is the risk of sharing a photo with its location?',
        'If you took it at home, it can reveal where you live to within a few metres. This happens mostly when you send it as a file or by email.'
      ],
      [
        'Don’t social networks remove it already?',
        'Many remove it from the published photo, but they have received the whole file first. Cleaning it before uploading does not depend on what each network does.'
      ]
    ]
  },
  'video-trim': {
    steps: [
      'Open the video.',
      'Drag the ends of the strip, or pause the video and press “Start here” and “End here”.',
      'Choose a fast or an exact cut and download it.'
    ],
    faq: [
      [
        'What is the difference between the fast and the exact cut?',
        'The fast one copies the video untouched, so it loses no quality, but it can only start on a key frame, which usually comes every few seconds. The exact one starts where you say, in exchange for encoding the picture again.'
      ],
      [
        'Why does the fast cut start a little earlier?',
        'Because the frame you chose is stored as a difference from the ones before it. The cut starts on the previous key frame so that it displays properly.'
      ]
    ]
  },
  'video-compress': {
    steps: [
      'Open the video.',
      'Choose how much to compress it, or “Down to a size” if it has to fit a limit.',
      'Lower the resolution if you want it even smaller, and download it.'
    ],
    faq: [
      [
        'How do I get it ready to send by email or chat?',
        'Choose “Down to a size” and type the limit you were given, in MB. If it comes out slightly too big, it is adjusted automatically.'
      ],
      [
        'Is the quality loss noticeable?',
        'With “A little”, hardly. With “A lot” or a very small size, yes: a lower resolution helps, because each pixel keeps more detail.'
      ],
      [
        'How long does it take?',
        'It depends on your device and on the length of the video, because all of it has to be encoded again. You can see the progress and cancel.'
      ]
    ]
  },
  'video-convert': {
    steps: [
      'Open the video.',
      'Choose the new format.',
      'Download it, or apply it and carry on with another task.'
    ],
    faq: [
      [
        'Which format should I choose?',
        'MP4, unless you were asked for another one: it opens in more places than any other.'
      ],
      [
        'Does it lose quality?',
        'If the picture suits the new format, it is copied as it is and nothing is lost. Otherwise it is encoded again in high quality and the difference is hard to notice. The page tells you which of the two applies.'
      ],
      [
        'Can I convert an AVI or a WMV?',
        'Yes. When you open it you are offered FFmpeg (12 MB), which turns it into an MP4. Then you can download it like that or choose another format.'
      ]
    ]
  },
  'video-frames': {
    steps: [
      'Open the video and pause it at the moment you want.',
      'Fine-tune with the previous and next frame buttons, and add it. Or ask for one every few seconds.',
      'Choose the format and download them, as a ZIP if there are several.'
    ],
    faq: [
      [
        'What quality do they have?',
        'The full size of the video. PNG loses nothing; JPG and WebP take up less space.'
      ],
      [
        'Why is it blurry?',
        'If the camera or the scene moves, every frame has some motion blur. Try the ones next to it: there is usually a sharper one.'
      ]
    ]
  },
  'video-gif': {
    steps: [
      'Open the video and mark a short section.',
      'Choose the width, the frames per second and the colors.',
      'Create the GIF, see how it looks and how much it takes up, and download it.'
    ],
    faq: [
      [
        'How do I make it smaller?',
        'Shorten the section and lower the width, which weigh the most. Then try 10 frames per second and 128 colors.'
      ],
      [
        'Why do the colors look worse?',
        'A GIF allows 256 colors per frame. It shows in gradients and dark scenes, and hardly at all in screen recordings and drawings.'
      ],
      [
        'Can a GIF have sound?',
        'No, the format does not support it. If you need it, trim the video and share it as a video.'
      ]
    ]
  },
  'video-audio': {
    steps: [
      'Open the video.',
      'Leave it whole or mark the section you want.',
      'Choose MP3, WAV or the original format, and download it.'
    ],
    faq: [
      [
        'Which format should I choose?',
        'The original if you do not want to lose anything, MP3 if it has to open anywhere, and WAV if you are going to edit it.'
      ],
      [
        'Which MP3 quality is enough?',
        'For speech, 128 kbit/s will do. For music, 192 or more. Going above what the video had does not improve the sound.'
      ]
    ]
  },
  'video-mute': {
    steps: [
      'Open the video.',
      'Check in the preview, which is already silent, that it makes sense without sound.',
      'Download it without audio, or apply it and carry on with another task.'
    ],
    faq: [
      [
        'Does the picture lose quality?',
        'No. It is copied as it is and only the sound is left out, which is why it takes so little time.'
      ],
      [
        'Can the sound be recovered later?',
        'Not from the new file: the audio is removed, not muted. Keep the original if you will need it.'
      ]
    ]
  },
  code: {
    steps: [
      'Pick the tool: JSON, CSV, regex, JWT, code to image, Git history, Git visualizer or package auditor.',
      'Paste your text, open a file or drop it on the page. There is an example to try.',
      'See the result, which updates as you type, and copy or download it.'
    ],
    faq: [
      [
        'Is my data sent to a server?',
        'No. Everything happens in your browser, so you can use it with work data. Nothing is kept once you close the page. The Git tools are different if you open something from GitHub: your browser requests it from GitHub. And the auditor sends the names and versions of the packages to the services it checks, but not the file.'
      ],
      [
        'Is there a size limit?',
        'Files of up to 100 MB can be opened, depending on your device memory. Long texts are not shown in full, but all of them is used.'
      ],
      [
        'Does it work offline?',
        'Yes, for anything you have already used. If you install the site as an app, every tool is saved.'
      ]
    ]
  },
  'code-json': {
    steps: [
      'Paste the JSON or open a file. If it has an error, you will see the line and the reason.',
      'Choose what to do: format it, explore it as a tree, compare it with another or convert it.',
      'Copy or download the result.'
    ],
    faq: [
      [
        'Does it change my numbers or the key order?',
        'No. Long identifiers keep every digit and the keys stay where they were, unless you ask to sort them.'
      ],
      [
        'Which paths does the search understand?',
        'The usual JSONPath ones: $.a.b, [0], [-1] for the last item, [*] for all and ..key to search at any level. Filters are not supported.'
      ],
      [
        'How are the TypeScript types built?',
        'It looks at every item in each list: a key missing from any of them becomes optional, and values of several types become a union.'
      ]
    ]
  },
  'code-csv': {
    steps: [
      'Open a CSV or paste the data. The separator is detected for you.',
      'Clean up what you do not need, search, and sort by clicking a column name.',
      'Draw a chart or download the table as CSV, TSV or JSON.'
    ],
    faq: [
      [
        'Does it understand decimal commas?',
        'Yes. Each column is read in full before deciding whether 1.234,5 and 1,234.5 use the comma for decimals or thousands.'
      ],
      [
        'Do accents from an Excel CSV look right?',
        'Yes, even if it is not UTF-8. The files you download here carry the mark that Excel needs to show them properly.'
      ],
      [
        'Can I open .xlsx files?',
        'No. In Excel or Google Sheets, save the sheet as CSV first.'
      ]
    ]
  },
  'code-regex': {
    steps: [
      'Type the expression, without the slashes, and tick the flags.',
      'Paste the test text: matches are highlighted and their groups are listed in the table.',
      'To replace, type the replacement and copy the result.'
    ],
    faq: [
      [
        'Does it work for Python, Java or PHP?',
        'It follows the JavaScript rules. The basics are the same everywhere, but details change: in Python, for example, a named group is (?P<name>…).'
      ],
      [
        'Why does it say it takes too long?',
        'Some expressions, such as (a+)+$, try millions of paths before giving up. It stops after two seconds. On a server, the same thing can freeze it.'
      ]
    ]
  },
  'code-jwt': {
    steps: [
      'Paste the token. If it starts with “Bearer”, there is no need to remove it.',
      'See its content and whether it is still in force.',
      'To know whether it is authentic, enter the key and check the signature.'
    ],
    faq: [
      [
        'Is it safe to paste a token here?',
        'It never leaves the browser and is not stored. Even so, a token in force is like a password: do not share it or leave it in a screenshot.'
      ],
      [
        'If I can read it, is it valid?',
        'No. Anyone can read or write the content of a JWT; the signature is what proves who made it.'
      ],
      [
        'Which signatures can it check?',
        'HS256, HS384 and HS512 with the secret key, and the RS, PS and ES families with the public key as PEM (BEGIN PUBLIC KEY), JWK or JWKS.'
      ]
    ]
  },
  'code-image': {
    steps: [
      'Paste the code or open a file. If you only want some lines, select them.',
      'Choose the theme, the background and the padding.',
      'Download the image as PNG, or copy it and paste it anywhere.'
    ],
    faq: [
      [
        'How do I fit a very long line?',
        'Choose a fixed width, such as 80 characters: lines that do not fit are wrapped, and all your screenshots end up equally wide.'
      ],
      [
        'Which resolution should I pick?',
        '2× looks sharp on almost any screen. Use 3× to project or print it.'
      ],
      [
        'Can a screen reader read the code?',
        'Not in an image. When you publish it, put the code in the alternative text or next to it, so it can be copied too.'
      ]
    ]
  },
  'code-history': {
    steps: [
      'Open a file on GitHub, copy its address and paste it here.',
      'Pick a commit, or step through the history with “Previous” and “Next”.',
      'See what it added in green and what it removed in red. Tick “Changes only” if the file is long.',
      'Open “Files in this commit” to see what else was changed or added, and jump to the history of any of them.'
    ],
    faq: [
      [
        'What is sent, and to whom?',
        'Your browser requests the commits and the file straight from GitHub, with no server in between. The token, if you add one, also goes only to GitHub.'
      ],
      [
        'Can I see private repositories?',
        'Yes, with a GitHub token that can read their contents. It stays in your browser until you press “Remove”. Each version then uses one of your 5000 requests per hour, but only the first time.'
      ],
      [
        'Why does the history start late?',
        'GitHub does not follow renames: if the file had another name, go to its first version, open “Files in this commit” and pick the one marked “Previous name”.'
      ]
    ]
  },
  'code-repository': {
    steps: [
      'Choose the folder of a project that uses Git, or enter the address of a GitHub repository.',
      'Press “Play” to watch the repository grow: each dot is a file, and authors move towards what they change.',
      'See which days had the most work, who did it and which files change most. Press an author to see only their work.',
      'Press one of the most changed files to see its history, if the repository is on GitHub.'
    ],
    faq: [
      [
        'Is my repository uploaded anywhere?',
        'No. The folder is read in your browser and never leaves it. If you enter a GitHub address, the commits are requested straight from GitHub.'
      ],
      [
        'Why does the animation sometimes lack detail?',
        'Finding out which files a commit changed uses one request, and without a token GitHub allows 60 per hour. If they are not enough, the repository still grows from the start, but in older commits files appear at roughly the right time. To see it exactly, use a token or choose the folder of the repository on your computer.'
      ],
      [
        'It cannot find the repository in my folder',
        'Choose the main folder of the project, the one that contains .git, which is usually hidden. On a phone, the browser may not let you choose folders.'
      ]
    ]
  },
  'code-audit': {
    steps: [
      'Paste the link to a GitHub repository, open the dependency files of your project or paste the contents of one. Lock files such as package-lock.json or Cargo.lock work best, because they have the exact version of everything installed.',
      'Press “Audit” and see which packages are vulnerable, from most to least serious.',
      'Expand a package to see each flaw, the version that fixes it, its license and how its project is doing.',
      'Download the result as CSV to keep it or share out the work.'
    ],
    faq: [
      [
        'Where does the data come from?',
        'Vulnerabilities come from OSV.dev, which gathers advisories from GitHub, PyPA, RustSec, Go and those about malicious packages. Licenses, dates and the OpenSSF Scorecard rating come from deps.dev. New versions come from the registry of each language or from deps.dev.'
      ],
      [
        'What is sent, and to whom?',
        'Only the name and version of each package, straight to those services. The file is read in your browser. If you use the link to a repository, its files are requested from GitHub, and the token, if you use one, only goes to GitHub. Anything the file marks as local, from Git or from a private registry is not checked, but a package.json does not say which registry each package comes from: if you have private packages, use the lock file.'
      ],
      [
        'If nothing shows up, is it safe?',
        'It means there are no published flaws for those versions, not that there are none. Repeat it now and then, because new advisories come out every day.'
      ],
      [
        'What do I do about a vulnerability?',
        'Update to the version shown, which fixes all the known ones, and test your project. If it belongs to an indirect package, updating the one that requires it is often enough. Not all of them affect every project: read the advisory to find out whether you use the part that fails.'
      ]
    ]
  },
  share: {
    steps: [
      'On the first device, press “Show my code” and scan it with the second one.',
      'The second one shows another code: scan it with the first and they are connected.',
      'Choose files on either device and press “Save” on the one that receives them.'
    ],
    faq: [
      [
        'Do the files go through a server?',
        'No, not in either mode. They travel encrypted from one device to the other over WebRTC. “QR only” does not use a server to connect them either: the codes carry everything needed.'
      ],
      [
        'When should I use PeerJS?',
        'When the first device has no camera or you would rather scan just once. In exchange, the public PeerJS server puts the two devices in touch.'
      ],
      [
        'Why won’t they connect?',
        'Usually they are not on the same network, or it is a guest or company WiFi that isolates devices. An active VPN can also prevent it.'
      ],
      [
        'Is there a size limit?',
        'No fixed one, but the file stays in the browser until you save it: on a phone, one of several gigabytes may fail.'
      ]
    ]
  },
  games: {
    steps: [
      'Pick a game from the list.',
      'Allow access if the browser asks: the karaoke needs your microphone.',
      'Play. There is nothing to sign up for or install.'
    ],
    faq: [
      [
        'Do they work offline?',
        'The karaoke does, once you have opened it. If you install the site as an app, it is downloaded with the other tools. Trastea needs a connection to open.'
      ],
      [
        'Is anything stored or sent?',
        'Nothing is sent to any server. What your microphone picks up in the karaoke is not recorded, and the songs you open in Trastea are stored only on your device.'
      ]
    ]
  },
  'game-karaoke': {
    steps: [
      'Plug in the microphone, press “Connect the microphone” and allow access. If you have several, choose which one to use.',
      'Pick a sample song or open your own: the audio or video and, if you have them, its lyrics as LRC or UltraStar.',
      'Press play and sing. With headphones or external speakers you can hear your voice over the music.'
    ],
    faq: [
      [
        'Where do I get synced lyrics?',
        'From an LRC file, which stores the time of each line, or from an UltraStar song, which also has the notes. If you only have the text, paste it and mark the times while the song plays: you can then save it as LRC.'
      ],
      [
        'How does scoring work?',
        'In the sample songs and in UltraStar ones your pitch is compared with each note, up to 10,000 points. You can sing in any octave. An LRC file has no notes, so there it only counts how many lines you sang.'
      ],
      [
        'Can I remove the vocals from a song?',
        'You can lower them. “Reduce the original vocals” removes what sounds the same in both speakers, which is usually the voice. It only works on stereo songs and depends on each mix: an instrumental version is best.'
      ],
      [
        'I hear a howl when I turn my voice on',
        'The microphone is picking up the speakers. Use headphones, move it away from them or lower the voice volume. Headphones also keep the music from counting as singing.'
      ],
      [
        'My voice sounds delayed',
        'That is the time the browser and the sound card take. Over a cable it is small; with Bluetooth headphones or speakers it is very noticeable, so they are best avoided.'
      ],
      [
        'Is my voice recorded or sent?',
        'No. The sound is analyzed in your browser and discarded right away, and the songs you open do not leave it either.'
      ]
    ]
  }
};
