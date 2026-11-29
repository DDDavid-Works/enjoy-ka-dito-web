'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { notesToHtml } from '@/lib/richText'
import { IMAGE_TYPES, uploadImage } from '@/lib/uploadImage'
import styles from './RichTextField.module.css'

type Props = {
  // HTML (older plain-text values are converted on load).
  value: string
  onChange: (html: string) => void
  ariaLabel: string
  placeholder?: string
  // Adds headings, quotes, links and photos (uploaded to the site). Off for quotation notes.
  rich?: boolean
}

type ButtonKey =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'heading2'
  | 'heading3'
  | 'blockquote'
  | 'bulletList'
  | 'orderedList'
  | 'link'

// A small WYSIWYG editor: bold, italic, underline and lists; with `rich`, also headings, quotes, links and photos.
export default function RichTextField({ value, onChange, ariaLabel, placeholder, rich = false }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const editorRef = useRef<Editor | null>(null)
  const [uploading, setUploading] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Uploads photos one by one and inserts each where the cursor is (or where they were dropped).
  async function insertPhotos(files: File[], position?: number) {
    const editor = editorRef.current
    if (!editor || !files.length) return
    setUploadError(null)
    let at = position
    for (const file of files) {
      setUploading((n) => n + 1)
      try {
        const uploaded = await uploadImage(file)
        const chain = editor.chain().focus()
        const content = { type: 'image', attrs: { src: uploaded.url, alt: '' } }
        if (at === undefined) chain.insertContent(content).run()
        else {
          chain.insertContentAt(at, content).run()
          at = editor.state.selection.to
        }
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Upload failed.')
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  const imageFiles = (list: FileList | null | undefined) =>
    Array.from(list ?? []).filter((file) => file.type.startsWith('image/'))

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: rich ? { levels: [2, 3] } : false,
        code: false,
        codeBlock: false,
        blockquote: rich ? {} : false,
        horizontalRule: false,
        link: rich ? { openOnClick: false, autolink: true, defaultProtocol: 'https' } : false,
      }),
      // Only uploaded photos: pasted base64 images would bloat the database.
      ...(rich ? [Image.configure({ allowBase64: false })] : []),
    ],
    content: notesToHtml(value),
    // The page is rendered on the server first; the editor only exists in the browser.
    immediatelyRender: false,
    editorProps: {
      attributes: { class: styles.content, role: 'textbox', 'aria-multiline': 'true', 'aria-label': ariaLabel },
      handlePaste: (_view, event) => {
        if (!rich) return false
        const files = imageFiles(event.clipboardData?.files)
        if (!files.length) return false
        void insertPhotos(files)
        return true
      },
      handleDrop: (view, event, _slice, moved) => {
        if (!rich || moved) return false
        const files = imageFiles(event.dataTransfer?.files)
        if (!files.length) return false
        const position = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
        void insertPhotos(files, position)
        return true
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
  })

  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  // Follow changes made outside the editor (the saved quotation loading, starting from a package).
  useEffect(() => {
    if (!editor) return
    const html = notesToHtml(value)
    if (!html && editor.isEmpty) return
    if (html !== editor.getHTML()) editor.commands.setContent(html, { emitUpdate: false })
  }, [editor, value])

  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold') ?? false,
      italic: editor?.isActive('italic') ?? false,
      underline: editor?.isActive('underline') ?? false,
      heading2: editor?.isActive('heading', { level: 2 }) ?? false,
      heading3: editor?.isActive('heading', { level: 3 }) ?? false,
      blockquote: editor?.isActive('blockquote') ?? false,
      bulletList: editor?.isActive('bulletList') ?? false,
      orderedList: editor?.isActive('orderedList') ?? false,
      link: editor?.isActive('link') ?? false,
      empty: editor?.isEmpty ?? true,
    }),
  })

  function editLink() {
    if (!editor) return
    const current = editor.getAttributes('link').href as string | undefined
    const input = window.prompt('Link address (leave empty to remove the link)', current ?? 'https://')
    if (input === null) return
    const href = input.trim()
    const chain = editor.chain().focus().extendMarkRange('link')
    if (!href || href === 'https://') chain.unsetLink().run()
    else chain.setLink({ href: /^(https?:|mailto:|tel:)/i.test(href) ? href : `https://${href}` }).run()
  }

  const basic: { key: ButtonKey; label: string; title: string; run: () => void }[] = [
    { key: 'bold', label: 'B', title: 'Bold', run: () => editor?.chain().focus().toggleBold().run() },
    { key: 'italic', label: 'I', title: 'Italic', run: () => editor?.chain().focus().toggleItalic().run() },
    { key: 'underline', label: 'U', title: 'Underline', run: () => editor?.chain().focus().toggleUnderline().run() },
  ]
  const headings: typeof basic = [
    { key: 'heading2', label: 'H2', title: 'Heading', run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
    { key: 'heading3', label: 'H3', title: 'Subheading', run: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
    { key: 'blockquote', label: '“ Quote', title: 'Quote', run: () => editor?.chain().focus().toggleBlockquote().run() },
  ]
  const lists: typeof basic = [
    { key: 'bulletList', label: '• List', title: 'Bulleted list', run: () => editor?.chain().focus().toggleBulletList().run() },
    { key: 'orderedList', label: '1. List', title: 'Numbered list', run: () => editor?.chain().focus().toggleOrderedList().run() },
  ]
  const buttons = rich
    ? [...basic, ...headings, ...lists, { key: 'link' as const, label: 'Link', title: 'Add or edit a link', run: editLink }]
    : [...basic, ...lists]

  return (
    <div
      className={`${styles.wrapper} ${active?.empty ? styles.empty : ''} ${rich ? styles.rich : ''}`}
      style={{ '--placeholder': JSON.stringify(placeholder ?? '') } as CSSProperties}
    >
      <div className={styles.toolbar} role="toolbar" aria-label={`${ariaLabel} formatting`}>
        {buttons.map((button) => (
          <button
            key={button.key}
            type="button"
            title={button.title}
            aria-pressed={active?.[button.key] ?? false}
            className={`${styles.button} ${styles[button.key] ?? ''} ${active?.[button.key] ? styles.active : ''}`}
            // Keep the text selection while clicking the toolbar.
            onMouseDown={(e) => e.preventDefault()}
            onClick={button.run}
            disabled={!editor}
          >
            {button.label}
          </button>
        ))}
        {rich && (
          <>
            <button
              type="button"
              title="Insert a photo (you can also paste or drop one into the text)"
              className={styles.button}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => fileInput.current?.click()}
              disabled={!editor || uploading > 0}
            >
              {uploading > 0 ? 'Uploading…' : '+ Photo'}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={IMAGE_TYPES.join(',')}
              multiple
              hidden
              onChange={(event) => {
                void insertPhotos(imageFiles(event.target.files))
                event.target.value = ''
              }}
            />
          </>
        )}
      </div>
      <EditorContent editor={editor} />
      {uploadError && (
        <p className={styles.error} role="alert">
          {uploadError}
        </p>
      )}
    </div>
  )
}
