import globalRules from 'jss-plugin-global';
import nested from 'jss-plugin-nested';
import sort from 'jss-plugin-props-sort';

// The UMD's private JSS instance only receives static component rules. A
// caller-provided instance on JssProvider keeps its own plugin configuration.
const pixel =
  /^(?:(?:max-|min-)?(?:width|height)|top|bottom|left|right|font-size|border(?:-[\w-]+)?-(?:width|radius)|(?:padding|margin)(?:-.+)?)$/;

const declarations = {
  onProcessStyle(style, rule) {
    const result = {};
    for (const name of Object.keys(style)) {
      const key = name.startsWith('--')
        ? name
        : name.replace(/[A-Z]/g, '-$&').toLowerCase().replace(/^ms-/, '-ms-');
      const value = style[name];

      // Keyframes only require property name conversion. At this point the
      // global and nested plugins have already consumed selectors.
      if (rule.type !== 'style') {
        result[key] = value;
        continue;
      }
      if (value === '' || value === null || value === undefined || typeof value === 'object')
        continue;
      result[key] =
        typeof value === 'number' && value !== 0 && pixel.test(key) ? value + 'px' : String(value);
    }
    return result;
  },
};

// Only the built-in declarations need prefixing. Keep the same keyframe
// and logical border names as the default preset on the supported engines.
function prefixer(probe) {
  if (!probe) return {};
  const moz = 'MozTransform' in probe;
  const webkit = !moz && 'WebkitTransform' in probe;
  if (!moz && !webkit) return {};

  const prefix = moz ? '-moz-' : '-webkit-';
  const properties = Object.create(null);
  if (moz || '-apple-trailing-word' in probe) {
    properties['user-select'] = prefix + 'user-select';
  }
  if (webkit) {
    if ('WebkitBorderStart' in probe) properties['border-inline-start'] = '-webkit-border-start';
    if ('WebkitBorderEnd' in probe) properties['border-inline-end'] = '-webkit-border-end';
    if (!('maskImage' in probe) && 'WebkitMaskImage' in probe) {
      for (const key of ['mask-image', 'mask-clip', 'mask-composite']) {
        properties[key] = prefix + key;
      }
    }
    if (!('backdropFilter' in probe) && 'WebkitBackdropFilter' in probe) {
      properties['backdrop-filter'] = '-webkit-backdrop-filter';
    }
  }

  return {
    onProcessRule(rule) {
      if (rule.type === 'keyframes' && rule.at === '@keyframes') {
        rule.at = '@' + prefix + 'keyframes';
      }
    },
    onProcessStyle(style, rule) {
      if (rule.type !== 'style') return style;
      for (const key of Object.keys(style)) {
        if (properties[key]) {
          style[properties[key]] = style[key];
          delete style[key];
        }
      }
      return style;
    },
  };
}

export default function preset(
  probe = typeof document === 'undefined' ? null : document.createElement('i').style,
) {
  return { plugins: [globalRules(), nested(), declarations, prefixer(probe), sort()] };
}
