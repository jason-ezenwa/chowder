import { createCn } from 'cn/config'

// Registers the type roles and control heights so a caller's class replaces the
// default instead of stacking, and a colour class never swallows a type role.
export const cn = createCn({
  extend: {
    theme: {
      spacing: ['control', 'control-sm', 'control-lg', 'field', 'field-lg'],
      radius: ['field', 'icon-tile'],
      shadow: ['thumb'],
    },
    classGroups: {
      'font-size': [
        {
          text: [
            'display-xl',
            'display-lg',
            'display',
            'headline',
            'hero',
            'hero-lead',
            'hero-section',
            'lede',
            'section',
            'title',
            'bar-title',
            'button',
            'button-lg',
            'group-label',
            'question',
            'reading',
            'reading-strong',
            'ui',
            'ui-strong',
            'small',
            'small-strong',
            'caption',
            'tab',
            'tile',
            'score',
            'label',
            'pill',
            'doc-title',
            'doc-body',
            'doc-caps',
            'wordmark',
            'field',
          ],
        },
      ],
    },
  },
})
