import { VerticalTextItemEditor } from "../vertical-text-carousel/VerticalTextItemEditor";

type RunningTextItemEditorProps = {
  items: string[];
  onChangeItems: (nextItems: string[]) => void;
};

export function RunningTextItemEditor({
  items,
  onChangeItems,
}: RunningTextItemEditorProps) {
  return (
    <VerticalTextItemEditor items={items} onChangeItems={onChangeItems} />
  );
}
