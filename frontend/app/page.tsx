import { Shell } from "@/components/shared/Shell";
import { BuilderCard } from "@/components/builder/BuilderCard";
import { ProjectCard } from "@/components/shared/ProjectCard";
import { Tag } from "@/components/shared/Tag";
import { LiveFeed } from "@/components/feed/LiveTicker";
import { IconTrendingUp, IconStack2, IconBolt } from "@tabler/icons-react";
import Link from "next/link";
import { fetchFeed } from "@/services/api";
import { AvatarColor } from "@/components/builder/BuilderCard";
import AddUserButton from "@/components/ui/AddUserButton";

function getAvatarColor(index: number): AvatarColor {
  const colors: AvatarColor[] = ['green', 'blue', 'purple', 'orange'];
  return colors[index % colors.length];
}

export default async function Home(props: { searchParams: Promise<{ search?: string, sort?: string, stack?: string }> }) {
  const searchParams = await props.searchParams;
  const sort = searchParams?.sort || 'momentum';
  const stack = searchParams?.stack;
  const feedData = await fetchFeed(searchParams?.search, sort, stack);
  const users = feedData?.users || [];
  
  const getSortLink = (newSort: string) => `/?sort=${newSort}${stack ? `&stack=${stack}` : ''}${searchParams?.search ? `&search=${searchParams.search}` : ''}`;
  const getAllStacksLink = () => `/?sort=${sort}${searchParams?.search ? `&search=${searchParams.search}` : ''}`;

  return (
    <Shell>
      <LiveFeed />
      <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-0 h-full min-w-0">
        {/* Main Feed Content */}
        <div className="p-4 border-r-[0.5px] border-border overflow-y-auto min-w-0">
          <div className="flex items-center gap-2 mb-[14px]">
            <div className="w-1.5 h-1.5 rounded-full bg-green animate-pulse"></div>
            <div className="font-mono text-[13px] font-semibold">Builder feed</div>
          </div>

          <div className="flex gap-1.5 mb-[14px] flex-wrap">
            <Link href={getSortLink('momentum')} className={`text-[10px] px-2 py-0.5 rounded-[20px] font-mono cursor-pointer border-[0.5px] ${sort === 'momentum' ? 'bg-[rgba(0,230,118,0.12)] border-[rgba(0,230,118,0.3)] text-green' : 'text-t2 border-border'}`}>Momentum</Link>
            <Link href={getSortLink('recent')} className={`text-[10px] px-2 py-0.5 rounded-[20px] font-mono cursor-pointer border-[0.5px] ${sort === 'recent' ? 'bg-[rgba(0,230,118,0.12)] border-[rgba(0,230,118,0.3)] text-green' : 'text-t2 border-border'}`}>Recent</Link>
            <Link href={getSortLink('shipped')} className={`text-[10px] px-2 py-0.5 rounded-[20px] font-mono cursor-pointer border-[0.5px] ${sort === 'shipped' ? 'bg-[rgba(0,230,118,0.12)] border-[rgba(0,230,118,0.3)] text-green' : 'text-t2 border-border'}`}>Shipped</Link>
            <div className="w-[1px] bg-border mx-[2px]"></div>
            <Link href={getAllStacksLink()} className={`text-[10px] px-2 py-0.5 rounded-[20px] font-mono cursor-pointer border-[0.5px] ${!stack ? 'bg-[rgba(0,230,118,0.12)] border-[rgba(0,230,118,0.3)] text-green' : 'text-t2 border-border'}`}>All stacks</Link>
          </div>

          {users.length === 0 ? (
            <div className="text-center py-10 text-t2 font-mono text-xs">
              No builders found. Is the backend running?
            </div>
          ) : (
            users.map((user: any, i: number) => (
              <BuilderCard
                key={user.id}
                profileUrl={`/profile/${user.github_username}`}
                name={user.name || user.github_username}
                username={user.github_username}
                isVerified={user.is_claimed}
                avatarInitials={(user.github_username || '??').substring(0, 2).toUpperCase()}
                avatarColor={getAvatarColor(i)}
                lastCommitTime="recently"
                shippedCount={user.total_projects || 0}
                momentumScore={user.momentum_score || 0}
                momentumStatus={
                  (user.momentum_score || 0) >= 80 ? 'on fire' :
                  (user.momentum_score || 0) >= 60 ? 'active' :
                  (user.momentum_score || 0) >= 40 ? 'building' :
                  (user.momentum_score || 0) >= 20 ? 'slow' : 'quiet'
                }
                stackTags={
                  <>
                    {(user.stack || []).slice(0, 3).map((lang: string) => (
                       <Tag key={lang} type={lang.toLowerCase() === 'typescript' ? 'ts' : lang.toLowerCase() === 'python' ? 'py' : 'default'} label={lang} />
                    ))}
                  </>
                }
                projects={
                  <>
                    {(user.projects || []).slice(0, 2).map((p: any) => (
                      <ProjectCard 
                        key={p.id}
                        name={p.name} 
                        description={p.description || "Project repository"} 
                        status={p.status || 'wip'}
                        demoUrl={p.demo_url}
                        githubUrl={p.github_url}
                        isCompact={true} 
                      />
                    ))}
                  </>
                }
              />
            ))
          )}

          {users.length > 0 && (
            <div className="mt-4">
              <Link href="/feed" className="w-full text-[11px] font-mono bg-bg3 border-[0.5px] border-border2 text-t1 px-3 py-2 rounded-md cursor-pointer flex items-center justify-center hover:bg-bg4 hover:text-white transition-colors">
                View all builders
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar Content */}
        <div className="p-4 bg-bg2 overflow-y-auto">
          <div className="mb-5">
            <div className="font-mono text-[11px] font-semibold text-t2 mb-2.5 flex items-center gap-1.5">
              <IconTrendingUp size={13} className="text-orange" />
              Trending this week
            </div>
            {users.slice(0, 5).map((builder: any, i: number) => (
              <div key={builder.id + '-trend'} className="flex items-center gap-2 mb-2">
                <div className="font-mono text-[10px] text-t3 w-3.5">{i + 1}</div>
                <div className={`w-[22px] h-[22px] rounded-full border-[0.5px] border-border flex items-center justify-center font-mono text-[9px] font-semibold shrink-0 bg-bg3 text-t1`}>
                  {(builder.name || builder.github_username || '??').substring(0, 2).toUpperCase()}
                </div>
                <div className="font-mono text-[11px] text-t1 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{builder.github_username}</div>
                <div className="font-mono text-[11px] text-t2">{builder.momentum_score || 0}</div>
              </div>
            ))}
          </div>

          <div className="mb-5">
            <div className="font-mono text-[11px] font-semibold text-t2 mb-2.5 flex items-center gap-1.5">
              <IconStack2 size={13} className="text-t1" />
              Top stacks at SRM
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Tag type="ts" label="TypeScript" className="text-[10px] w-16 text-center" />
                <div className="flex-1 h-[3px] bg-bg4 rounded-[2px]"><div className="w-[78%] h-[3px] bg-[#3178c6] rounded-[2px]"></div></div>
                <span className="text-[10px] text-t2 font-mono w-6 text-right">78%</span>
              </div>
              <div className="flex items-center gap-2">
                <Tag type="py" label="Python" className="text-[10px] w-16 text-center" />
                <div className="flex-1 h-[3px] bg-bg4 rounded-[2px]"><div className="w-[65%] h-[3px] bg-[#3572a5] rounded-[2px]"></div></div>
                <span className="text-[10px] text-t2 font-mono w-6 text-right">65%</span>
              </div>
            </div>
          </div>

          <div className="bg-bg3 border-[0.5px] border-[rgba(0,230,118,0.2)] rounded-lg p-3">
            <div className="font-mono text-[11px] font-semibold mb-2 flex items-center gap-1.5">
              <IconBolt size={13} className="text-green" />
              What is this?
            </div>
            <p className="text-[11px] text-t2 leading-relaxed mb-2">BuildFeed ranks SRM developers by what they <span className="text-t1">actually ship</span> — commits, launched projects, consistent output.</p>
            <p className="text-[11px] text-t2 leading-relaxed mb-3">No followers. No influencers. <span className="text-t1">Just builders.</span></p>
            <AddUserButton />
          </div>
        </div>
      </div>
    </Shell>
  );
}
