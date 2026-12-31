import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  View,
  type ViewProps,
  type ScrollViewProps,
  type TextInputProps,
} from 'react-native';
import { useReducedMotion } from '../theme/motion';
import { keyboardOverlap, inputScrollTarget } from './keyboardGeometry';

// Measure the outer view, which stays full size even when its children shrink.
// Android may already resize the window (especially inside Modal).
export function KeyboardArea({ style, ...props }: ViewProps) {
  const area = useRef<React.ComponentRef<typeof View>>(null);
  const [inset, setInset] = useState(0);
  const keyboardTop = useRef(
    Platform.OS === 'web' ? undefined : Keyboard.metrics()?.screenY,
  );
  const update = useCallback(() => {
    area.current?.measureInWindow((_, y, _w, h) => {
      setInset(keyboardOverlap(y, h, keyboardTop.current));
    });
  }, []);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(
      ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow',
      (e) => {
        keyboardTop.current = e.endCoordinates.screenY;
        if (ios) Keyboard.scheduleLayoutAnimation(e);
        update();
      },
    );
    const hide = Keyboard.addListener(
      ios ? 'keyboardWillHide' : 'keyboardDidHide',
      (e) => {
        keyboardTop.current = undefined;
        if (ios) Keyboard.scheduleLayoutAnimation(e);
        setInset(0);
      },
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [update]);
  return (
    <View
      {...props}
      ref={area}
      collapsable={false}
      style={[style, { paddingBottom: inset }]}
      onLayout={Platform.OS === 'web' ? undefined : update}
    />
  );
}

type Field = React.ComponentRef<typeof TextInput>;
const FocusContext = createContext<((input: Field | null) => void) | undefined>(
  undefined,
);

export function FormInput(props: TextInputProps) {
  const focus = useContext(FocusContext);
  const ref = useRef<Field>(null);
  return (
    <TextInput
      {...props}
      ref={ref}
      onFocus={(event) => {
        props.onFocus?.(event);
        focus?.(ref.current);
      }}
      onBlur={(event) => {
        props.onBlur?.(event);
        focus?.(null);
      }}
    />
  );
}

export function FormScrollView({ children, ...props }: ScrollViewProps) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const field = useRef<Field | null>(null);
  const offset = useRef(0);
  const frame = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion();
  const reveal = useCallback(() => {
    if (Platform.OS === 'web' || !field.current) return;
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const input = field.current;
      const view = scroll.current;
      if (!input || !view) return;
      view.getNativeScrollRef()?.measureInWindow((_, top, _width, height) => {
        input.measureInWindow((_x, y, _w, h) => {
          if (!height || !h || field.current !== input || !input.isFocused())
            return;
          const target = inputScrollTarget(offset.current, height, y - top, h);
          if (Math.abs(target - offset.current) > 1)
            view.scrollTo({ y: target, animated: !reduced });
        });
      });
    });
  }, [reduced]);
  const focus = useCallback(
    (input: Field | null) => {
      field.current = input;
      reveal();
    },
    [reveal],
  );
  useEffect(
    () => () => {
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    },
    [],
  );
  return (
    <FocusContext.Provider value={focus}>
      <ScrollView
        {...props}
        ref={scroll}
        scrollEventThrottle={16}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y;
          props.onScroll?.(e);
        }}
        onLayout={(e) => {
          props.onLayout?.(e);
          reveal();
        }}
        onContentSizeChange={(w, h) => {
          props.onContentSizeChange?.(w, h);
          reveal();
        }}
      >
        {children}
      </ScrollView>
    </FocusContext.Provider>
  );
}
