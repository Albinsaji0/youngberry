import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QrCode, Keyboard, Search, Camera } from "lucide-react";
import { MyCodeTab } from "./MyCodeTab";
import { ScanCodeTab } from "./ScanCodeTab";
import { EnterCodeTab } from "./EnterCodeTab";
import { SearchUsernameTab } from "./SearchUsernameTab";

interface AddFriendSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  myFriendCode: string | null;
  myUsername: string | null;
  onSendRequest: (userId: string) => Promise<boolean>;
  onSearchByCode: (code: string) => Promise<any>;
  onSearchByUsername: (term: string) => Promise<any[]>;
}

export function AddFriendSheet({
  open,
  onOpenChange,
  myFriendCode,
  myUsername,
  onSendRequest,
  onSearchByCode,
  onSearchByUsername,
}: AddFriendSheetProps) {
  const [activeTab, setActiveTab] = useState("my-code");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl">
        <SheetHeader className="pb-4">
          <SheetTitle className="text-xl">Add Friend</SheetTitle>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="my-code" className="flex flex-col gap-1 py-2 text-xs">
              <QrCode className="w-4 h-4" />
              My Code
            </TabsTrigger>
            <TabsTrigger value="scan" className="flex flex-col gap-1 py-2 text-xs">
              <Camera className="w-4 h-4" />
              Scan
            </TabsTrigger>
            <TabsTrigger value="enter-code" className="flex flex-col gap-1 py-2 text-xs">
              <Keyboard className="w-4 h-4" />
              Enter Code
            </TabsTrigger>
            <TabsTrigger value="search" className="flex flex-col gap-1 py-2 text-xs">
              <Search className="w-4 h-4" />
              Search
            </TabsTrigger>
          </TabsList>

          <div className="mt-6 pb-20">
            <TabsContent value="my-code" className="mt-0">
              <MyCodeTab friendCode={myFriendCode} username={myUsername} />
            </TabsContent>

            <TabsContent value="scan" className="mt-0">
              <ScanCodeTab
                onCodeScanned={async (code) => {
                  const user = await onSearchByCode(code);
                  if (user) {
                    await onSendRequest(user.user_id);
                    onOpenChange(false);
                  }
                }}
              />
            </TabsContent>

            <TabsContent value="enter-code" className="mt-0">
              <EnterCodeTab
                onSearchByCode={onSearchByCode}
                onSendRequest={async (userId) => {
                  const result = await onSendRequest(userId);
                  if (result) onOpenChange(false);
                }}
              />
            </TabsContent>

            <TabsContent value="search" className="mt-0">
              <SearchUsernameTab
                onSearchByUsername={onSearchByUsername}
                onSendRequest={async (userId) => {
                  const result = await onSendRequest(userId);
                  if (result) onOpenChange(false);
                }}
              />
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
