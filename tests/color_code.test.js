// 色コードの判定のテスト
import { normalizeColorCode } from '../src/classes/color_code';

describe('色コードの判定', () => {
  it('3 桁・6 桁の色コードを「#rrggbb」（小文字）にそろえる', () => {
    expect(normalizeColorCode('#FF4500')).toBe('#ff4500');
    expect(normalizeColorCode('#f00')).toBe('#ff0000');
    expect(normalizeColorCode('1e90ff')).toBe('#1e90ff');
    expect(normalizeColorCode(' #abc ')).toBe('#aabbcc');
  });

  it('色コードとして読めなければ null（入力の途中など）', () => {
    expect(normalizeColorCode('#ff45')).toBeNull();
    expect(normalizeColorCode('#ggg')).toBeNull();
    expect(normalizeColorCode('red')).toBeNull();
    expect(normalizeColorCode('')).toBeNull();
    expect(normalizeColorCode(null)).toBeNull();
  });
});
