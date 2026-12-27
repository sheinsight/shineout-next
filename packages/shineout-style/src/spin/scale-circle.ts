// The scale class is on each item, inside the shared fadingCircle wrapper.
export default {
  boxSizing: 'border-box',
  '& svg': {
    animation: '$scale-circle 1.2s infinite ease-in-out both',
  },
};
