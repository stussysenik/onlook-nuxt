import { describe, it, expect } from 'vitest'
import { ELEMENTS, ELEMENT_BY_TYPE } from '~/lib/elements'

describe('ELEMENTS palette', () => {
  it('has 8 element definitions', () => {
    expect(ELEMENTS).toHaveLength(8)
  })

  it('each element has required fields', () => {
    for (const el of ELEMENTS) {
      expect(el.type).toBeTruthy()
      expect(el.label).toBeTruthy()
      expect(el.tag).toBeTruthy()
      expect(el.icon).toBeTruthy()
      expect(el.defaultStyles).toBeTypeOf('object')
      expect(el.container).toBeTypeOf('boolean')
    }
  })

  it('container elements are section and container', () => {
    const containers = ELEMENTS.filter((e) => e.container)
    expect(containers.map((c) => c.type)).toEqual(['section', 'container'])
  })

  it('content elements are not containers', () => {
    const content = ELEMENTS.filter((e) => !e.container)
    expect(content.length).toBeGreaterThan(0)
    for (const el of content) {
      expect(el.container).toBe(false)
    }
  })

  it('heading has default text', () => {
    expect(ELEMENT_BY_TYPE.heading.defaultText).toBe('Heading')
  })

  it('button has default text', () => {
    expect(ELEMENT_BY_TYPE.button.defaultText).toBe('Get Started')
  })

  it('image has alt prop', () => {
    expect(ELEMENT_BY_TYPE.image.defaultProps).toMatchObject({ alt: 'Image' })
  })

  it('link has href prop', () => {
    expect(ELEMENT_BY_TYPE.link.defaultProps).toMatchObject({ href: '#' })
  })

  it('section has flex column layout defaults', () => {
    const s = ELEMENT_BY_TYPE.section
    expect(s.defaultStyles.display).toBe('flex')
    expect(s.defaultStyles.flexDirection).toBe('column')
  })

  it('all element types are unique', () => {
    const types = ELEMENTS.map((e) => e.type)
    expect(new Set(types).size).toBe(types.length)
  })

  it('ELEMENT_BY_TYPE is a complete lookup', () => {
    for (const el of ELEMENTS) {
      expect(ELEMENT_BY_TYPE[el.type]).toBe(el)
    }
  })
})
