import {
  applyCanvasBackground,
  useDraftCanvasBackground,
} from '@/components/canvas/canvas-background';
import { useFetchAgent } from '@/hooks/use-agent-request';
import {
  GlobalVariableType,
  RAGFlowNodeType,
  DSL,
} from '@/interfaces/database/agent';
import { useCallback } from 'react';
import { useParams } from 'react-router';
import useGraphStore from '../store';
import { graphToDsl } from '../utils/dsl-bridge';
import { getRestoredDraftBase } from './draft-session';

export const useBuildDslData = () => {
  const { id } = useParams();
  const { data } = useFetchAgent();

  const buildDslData = useCallback(
    (
      currentNodes?: RAGFlowNodeType[],
      otherParam?: { globalVariables: Record<string, GlobalVariableType> },
    ) => {
      const { nodes, edges } = useGraphStore.getState();
      const setting = id
        ? useDraftCanvasBackground.getState().settings[id]
        : undefined;
      const restored = id ? getRestoredDraftBase(id) : undefined;
      const dsl = graphToDsl(
        currentNodes ?? nodes,
        edges,
        (restored as DSL | undefined) ?? data?.dsl ?? ({} as DSL),
        otherParam?.globalVariables,
      );
      if (!setting) return dsl;
      return applyCanvasBackground(dsl, setting);
    },
    [data?.dsl, id],
  );

  return { buildDslData };
};
