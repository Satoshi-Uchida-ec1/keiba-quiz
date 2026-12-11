import { useEffect, useState } from "react";

/** 表示した直後に false→true に変わる。バーやリングを 0 から伸ばす演出に使う（動きを減らす設定では CSS 側で止める） */
export function useGrown(): boolean {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return grown;
}
