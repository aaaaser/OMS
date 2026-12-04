import type { OmsTextItem } from "../../../types/workspace";
import { VerticalTextItemEditor } from "../vertical-text-carousel/VerticalTextItemEditor";

type RunningTextItemEditorProps = {
  items: string[];
  textItems?: OmsTextItem[];
  onChangeItems: (nextItems: string[]) => void;
  onChangeTextItems?: (
    nextItems: string[],
    nextTextItems: OmsTextItem[]
  ) => void;
};

export function RunningTextItemEditor({
  items,
  textItems,
  onChangeItems,
  onChangeTextItems,
}: RunningTextItemEditorProps) {
  return (
    <VerticalTextItemEditor
      items={items}
      textItems={textItems}
      onChangeItems={onChangeItems}
      onChangeTextItems={onChangeTextItems}
    />
  );
}

