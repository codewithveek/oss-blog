"use client";
import { memo, PropsWithChildren } from "react";
import { ChevronDownIcon } from "lucide-react";
import type { NodeViewProps } from "@tiptap/core";
import { NodeViewContent } from "@tiptap/react";
import {
  Callout,
  calloutLabel,
  CALLOUT_VARIANTS,
  isCalloutVariant,
} from "@/src/components/content/callout";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";

interface PenstackBlockquoteRendererProps {
  isEditing?: boolean;
  node: Partial<NodeViewProps["node"]>;
  updateAttributes?: (attrs: Record<string, unknown>) => void;
}

/**
 * Quote or callout block. In the editor it adds a picker for the variant;
 * outside it renders like the article page.
 */
function PenstackBlockquoteRenderer({
  isEditing = true,
  node,
  updateAttributes,
  children,
}: PropsWithChildren<PenstackBlockquoteRendererProps>) {
  const variant = isCalloutVariant(node?.attrs?.variant) ? node.attrs.variant : "plain";
  const body = isEditing ? <NodeViewContent /> : children;

  const block =
    variant === "plain" ? (
      <blockquote className="my-0">{body}</blockquote>
    ) : (
      <Callout variant={variant} className="my-0">
        {body}
      </Callout>
    );

  if (!isEditing) return <div className="my-7">{block}</div>;

  return (
    <div className="group/quote relative my-7">
      <div
        contentEditable={false}
        className="absolute -top-3 right-2 z-10 opacity-0 transition-opacity group-focus-within/quote:opacity-100 group-hover/quote:opacity-100"
      >
        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-xs font-medium shadow-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
            {calloutLabel(variant)}
            <ChevronDownIcon className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {CALLOUT_VARIANTS.map((option) => (
              <DropdownMenuItem
                key={option}
                onClick={() => updateAttributes?.({ variant: option })}
              >
                {calloutLabel(option)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {block}
    </div>
  );
}

export default memo(PenstackBlockquoteRenderer);
