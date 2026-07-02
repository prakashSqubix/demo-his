import { Excalidraw, MainMenu } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import "@excalidraw/excalidraw/index.css";

interface ExcalidrawWrapperProps {
    initialData: ExcalidrawInitialDataState | null;
    viewModeEnabled: boolean;
    onApiInit: (api: ExcalidrawImperativeAPI | null) => void;
}

const ExcalidrawWrapper = ({ initialData, viewModeEnabled, onApiInit }: ExcalidrawWrapperProps) => {
    return (
        <div style={{ height: "100%", width: "100%" }}>
            <Excalidraw
                excalidrawAPI={(api) => onApiInit(api)}
                initialData={initialData}
                viewModeEnabled={viewModeEnabled}
                zenModeEnabled={false}
                gridModeEnabled={false}
                theme="light"
                UIOptions={{
                    canvasActions: {
                        loadScene: false,
                        saveToActiveFile: false,
                        export: false,
                        saveAsImage: false
                    }
                }}
            >
                <MainMenu>
                    <MainMenu.DefaultItems.ClearCanvas />
                    <MainMenu.DefaultItems.ToggleTheme />
                    <MainMenu.DefaultItems.ChangeCanvasBackground />
                </MainMenu>
            </Excalidraw>
        </div>
    );
};

export default ExcalidrawWrapper;
