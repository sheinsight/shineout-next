import { styled } from '../jss-style';
import commonStyle, {
  animations,
  carouselAnimations,
  scaleYAnimation,
  bounceAnimation,
} from './common';

const useCommonStyle = styled(commonStyle, 'common');
export {
  commonStyle,
  useCommonStyle,
  animations,
  carouselAnimations,
  scaleYAnimation,
  bounceAnimation,
};
export default useCommonStyle;
