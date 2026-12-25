/**
 * The conversation for the prototype. The people and the company are made up.
 * One line: who (t - the other person, w - waxe), time, then text. @name - photo.
 */
export type Message = { mine: boolean; time: string; minute: number; day: string; text?: string; photo?: string };

const talk = (days: [string, string][]): Message[] => days.flatMap(([day, lines]) => lines.trim().split('\n').map((line) => {
  const [, who, time, rest] = /^(\S) (\d\d:\d\d) (.+)$/.exec(line.trim())!, [h, m] = time.split(':').map(Number);
  const base = { mine: who === 'w', time, minute: h * 60 + m, day };
  return rest[0] === '@' ? { ...base, photo: rest.slice(1) } : { ...base, text: rest };
}));

export const CHAT = {
  name: 'Julia Brandt', avatar: 'julia', status: 'online', messages: talk([
    ['December 22', `
      w 15:20 Hi Julia! The three directions are ready
      w 15:21 The first one is quiet, only the letters. The second is built around the curve of the armrest, it works well on small labels. The third is the loudest, with a big orange circle, and I think it will look best in the shop windows. I would go with the second and take the orange from the third
      t 16:02 I like where this is going
      t 16:03 I'll show them to the board tomorrow
      w 16:10 Good luck!`],
    ['December 23', `
      w 18:40 Any news from the board?
      t 18:45 They want one more day to think`],
    ['Today', `
      t 09:12 Morning! Can you talk?
      w 09:14 I'm on the train, better write
      t 09:15 Then make sure nobody is reading over your shoulder
      t 09:16 The board said yes. The new name goes public on January 12
      w 09:17 Great news! Who else knows?
      t 09:18 Five people, and now you
      t 09:20 @chair
      t 09:20 The first chair. Please don't show it to anyone yet
      w 09:23 It's beautiful
      t 09:26 The budget is 14,000 for the identity and 3,500 for the launch film`]]),
};
