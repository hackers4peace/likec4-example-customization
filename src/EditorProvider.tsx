import {
  createLikeC4Editor,
  LikeC4EditorProvider,
  type LikeC4EditorCallbacks,
} from 'likec4/react'
import { useLikeC4Model } from 'likec4:react'
import { isRpcAvailable, likec4rpc } from 'likec4:rpc'
import type {
  LayoutedView,
  LayoutType,
  ProjectId,
  ViewChange,
  ViewId,
} from 'likec4/model'
import { useMemo, type PropsWithChildren } from 'react'

/**
 * Wraps the app in LikeC4EditorProvider, mirroring how LikeC4's bundled
 * `__app__` wires its editor (see `node_modules/likec4/__app__/src/main.mjs`
 * around the `ViewEditor` component).
 *
 * - `fetchView` returns the LikeC4ViewModel's `$view` (latest auto-layout) for
 *   layoutType==='auto' and `$layouted` (manual layout applied) otherwise.
 * - `handleChange` forwards the ViewChange to the vite-plugin RPC, which the
 *   language service writes to `likec4/.likec4/<viewId>.likec4.snap`.
 *
 * In <App/>, the <ReactLikeC4> is set with `enableCompareWithLatest` and
 * `reactFlowProps.nodesDraggable`, so dragging a node fires xyflow's drag-end,
 * which ("edit.move.end" -> "pushHistory" -> "scheduleSync") raises
 * `change.sync-snapshot` against the editor actor. The editor actor builds a
 * `SaveViewSnapshot` from current xyflow positions (see `makeSnapshot` /
 * `createViewChange` in LikeC4's DiagramActorProvider.mjs) and forwards it to
 * our `handleChange` here -> `likec4rpc.updateView`.
 *
 * When `isRpcAvailable === false` (production preview), the editor provider is
 * not rendered so children render with Channel A rendering only and no
 * persistence.
 */
export function EditorProvider({ children }: PropsWithChildren) {
  const model = useLikeC4Model()
  const projectId = model.projectId as ProjectId

  const editor = useMemo<LikeC4EditorCallbacks>(() => {
    return createLikeC4Editor({
      fetchView(viewId: ViewId, layoutType?: LayoutType) {
        const viewModel = model.findView(viewId)
        if (!viewModel) {
          throw new Error(`View not found: ${viewId}`)
        }
        // Mirror the bundled LikeC4 app: `auto` -> latest auto-layout; anything
        // else (undefined / 'manual') -> manual layout applied.
        return (layoutType === 'auto' ? viewModel.$view : viewModel.$layouted) as LayoutedView
      },
      async handleChange(viewId: ViewId, change: ViewChange) {
        if (!isRpcAvailable) {
          throw new Error('likec4:rpc is not available in this build')
        }
        await likec4rpc.updateView({ projectId, viewId, change })
      },
    })
  }, [model, projectId])

  if (!isRpcAvailable) {
    // Graceful degradation for `vite preview` of a production build.
    return <>{children}</>
  }

  return <LikeC4EditorProvider editor={editor}>{children}</LikeC4EditorProvider>
}
