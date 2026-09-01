// ── Element palette ─────────────────────────────────────────────────────────
// The set of draggable primitives. Each carries sensible defaults so dropping
// one on the canvas produces a visible, styled element immediately.

export interface ElementDef {
  type: string
  label: string
  tag: string
  icon: string
  defaultText?: string
  defaultStyles: Record<string, string>
  defaultProps?: Record<string, string>
  container: boolean
}

export const ELEMENTS: ElementDef[] = [
  {
    type: 'section',
    label: 'Section',
    tag: 'section',
    icon: '▭',
    defaultStyles: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: '120px',
      padding: '32px',
      gap: '16px',
      boxSizing: 'border-box',
    },
    container: true,
  },
  {
    type: 'container',
    label: 'Container',
    tag: 'div',
    icon: '▢',
    defaultStyles: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: '80px',
      padding: '16px',
      gap: '12px',
      boxSizing: 'border-box',
    },
    container: true,
  },
  {
    type: 'heading',
    label: 'Heading',
    tag: 'h2',
    icon: 'H',
    defaultText: 'Heading',
    defaultStyles: {
      fontSize: '28px',
      fontWeight: '700',
      color: '#1a1a1a',
      margin: '0',
    },
    container: false,
  },
  {
    type: 'text',
    label: 'Paragraph',
    tag: 'p',
    icon: '¶',
    defaultText: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    defaultStyles: {
      fontSize: '16px',
      lineHeight: '1.6',
      color: '#444',
      margin: '0',
    },
    container: false,
  },
  {
    type: 'button',
    label: 'Button',
    tag: 'button',
    icon: '▣',
    defaultText: 'Get Started',
    defaultStyles: {
      padding: '12px 24px',
      fontSize: '15px',
      fontWeight: '600',
      color: '#fff',
      backgroundColor: '#4f46e5',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      alignSelf: 'flex-start',
    },
    container: false,
  },
  {
    type: 'image',
    label: 'Image',
    tag: 'img',
    icon: '🖼',
    defaultStyles: {
      width: '100%',
      height: '180px',
      objectFit: 'cover',
      borderRadius: '8px',
      backgroundColor: '#e5e7eb',
    },
    defaultProps: {
      alt: 'Image',
    },
    container: false,
  },
  {
    type: 'link',
    label: 'Link',
    tag: 'a',
    icon: '🔗',
    defaultText: 'Learn more →',
    defaultStyles: {
      color: '#4f46e5',
      fontSize: '15px',
      fontWeight: '500',
      textDecoration: 'none',
    },
    defaultProps: { href: '#' },
    container: false,
  },
  {
    type: 'divider',
    label: 'Divider',
    tag: 'hr',
    icon: '—',
    defaultStyles: {
      width: '100%',
      border: 'none',
      borderTop: '1px solid #e5e7eb',
      margin: '8px 0',
    },
    container: false,
  },
]

export const ELEMENT_BY_TYPE: Record<string, ElementDef> = Object.fromEntries(
  ELEMENTS.map((e) => [e.type, e]),
)
