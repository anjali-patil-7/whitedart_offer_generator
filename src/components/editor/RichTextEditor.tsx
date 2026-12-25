import React, { useEffect, useState } from 'react';
import { Editor, EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import {
  prepareTemplateHtmlForEditor,
  restoreTemplateHtmlFromEditor,
} from '@/src/services/template.service';

const ConditionalTableRow = TableRow.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      'data-hbs-if': {
        default: null,
        parseHTML: (element) => element.getAttribute('data-hbs-if'),
        renderHTML: (attributes) =>
          attributes['data-hbs-if']
            ? { 'data-hbs-if': String(attributes['data-hbs-if']) }
            : {},
      },
    };
  },
});
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Redo2,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from 'lucide-react';
import { cn } from '@/src/utils/cn';
import { Button } from '@/src/components/ui/Button';
import { Input, Label } from '@/src/components/ui/FormControls';
import { Dialog } from '@/src/components/ui/Dialog';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onEditorReady?: (editor: Editor | null) => void;
  onFocusEditor?: () => void;
  compact?: boolean;
  readOnly?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  onEditorReady,
  onFocusEditor,
  compact = false,
  readOnly = false,
}: RichTextEditorProps) {
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
        },
        underline: {},
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Table.configure({
        resizable: false,
      }),
      ConditionalTableRow,
      TableHeader,
      TableCell,
    ],
    content: prepareTemplateHtmlForEditor(value),
    editable: !readOnly,
    onUpdate: ({ editor: ed }) => {
      onChange(restoreTemplateHtmlFromEditor(ed.getHTML()));
    },
    onFocus: () => {
      onFocusEditor?.();
    },
  });

  useEffect(() => {
    onEditorReady?.(editor);
    return () => onEditorReady?.(null);
  }, [editor, onEditorReady]);

  // Sync external template reset / switching without disturbing normal typing
  useEffect(() => {
    if (!editor) return;
    const currentRestored = restoreTemplateHtmlFromEditor(editor.getHTML());
    const incomingRestored = restoreTemplateHtmlFromEditor(value);
    if (incomingRestored !== currentRestored) {
      editor.commands.setContent(prepareTemplateHtmlForEditor(value) || '<p></p>', {
        emitUpdate: false,
      });
    }
  }, [value, editor]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [readOnly, editor]);

  if (!editor) return null;

  const openLinkModal = () => {
    const previousUrl = editor.getAttributes('link').href || 'https://';
    setLinkUrl(previousUrl);
    setLinkDialogOpen(true);
  };

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      const safeUrl =
        /^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)
          ? trimmed
          : `https://${trimmed}`;
      editor.chain().focus().extendMarkRange('link').setLink({ href: safeUrl }).run();
    }
    setLinkDialogOpen(false);
  };

  const ToolbarBtn = ({
    active,
    disabled,
    onClick,
    title,
    children,
  }: {
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    title: string;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled || readOnly}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'h-8 px-2 rounded-md inline-flex items-center justify-center text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none',
        active
          ? 'bg-indigo-100 text-indigo-800'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
      )}
    >
      {children}
    </button>
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50/80 px-2.5 py-2">
        <ToolbarBtn
          title="Paragraph"
          active={editor.isActive('paragraph')}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          <Pilcrow className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 2"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 3"
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <div className="h-5 w-px bg-slate-200 mx-1" />

        <ToolbarBtn
          title="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Underline"
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <div className="h-5 w-px bg-slate-200 mx-1" />

        <ToolbarBtn
          title="Align Left"
          active={editor.isActive({ textAlign: 'left' })}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Align Center"
          active={editor.isActive({ textAlign: 'center' })}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Align Right"
          active={editor.isActive({ textAlign: 'right' })}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          <AlignRight className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <div className="h-5 w-px bg-slate-200 mx-1" />

        <ToolbarBtn
          title="Bullet List"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Numbered List"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <div className="h-5 w-px bg-slate-200 mx-1" />

        <ToolbarBtn
          title="Insert 3x3 Table"
          active={editor.isActive('table')}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          <TableIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        {editor.isActive('table') && (
          <>
            <ToolbarBtn
              title="Add Row Below"
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              +Row
            </ToolbarBtn>
            <ToolbarBtn
              title="Delete Table"
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              <Trash2 className="h-3.5 w-3.5 text-red-600" />
            </ToolbarBtn>
          </>
        )}

        <ToolbarBtn
          title="Add or Edit Link"
          active={editor.isActive('link')}
          onClick={openLinkModal}
        >
          <Link2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        {editor.isActive('link') && (
          <ToolbarBtn
            title="Remove Link"
            onClick={() => editor.chain().focus().unsetLink().run()}
          >
            <Unlink className="h-3.5 w-3.5" />
          </ToolbarBtn>
        )}

        <div className="ml-auto flex items-center gap-1">
          <ToolbarBtn
            title="Undo"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn
            title="Redo"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 className="h-3.5 w-3.5" />
          </ToolbarBtn>
        </div>
      </div>

      {/* Editor Content */}
      <EditorContent
        editor={editor}
        className={cn(
          'tiptap-editor bg-white',
          compact && 'tiptap-editor-compact',
          readOnly && 'bg-slate-50/50',
        )}
      />

      <Dialog
        open={linkDialogOpen}
        onClose={() => setLinkDialogOpen(false)}
        title="Insert Hyperlink"
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={applyLink} className="space-y-4">
          <div>
            <Label htmlFor="tiptap-link-url">Destination URL</Label>
            <Input
              id="tiptap-link-url"
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setLinkDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Apply Link</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
