---
approved: true
title: "Can an AI Coding Agent Trust Exit Code 0 When Debugging Ruby?"
description: "A broken Ruby script exited cleanly under rdbg. Reproduce the false success, trace a Rake test in the right process and check that the fix covers the last page."
pubDate: 2026-12-26
category: "AI systems"
tags: [ruby, coding-agents, debugging, testing, rdbg]
toolRefs: [taskman-53ae643d, squeeze-f1286a68, twain-acbdd2ad]
sources:
  - { url: "https://www.ruby-lang.org/en/news/2026/12/25/ruby-4-1-0-released/", title: "Ruby 4.1.0 release notes on debugging with coding agents", observedAt: "2026-12-26" }
  - { url: "https://github.com/ruby/debug/releases/tag/v1.12.0", title: "Ruby debug 1.12.0 release notes for batch mode", observedAt: "2026-12-26" }
  - { url: "https://github.com/ruby/debug#batch-mode-especially-for-ai-agents", title: "The rdbg guide to batch commands, logpoints and exit status", observedAt: "2026-12-26" }
  - { url: "https://x.com/kamel_laimene/status/2136718846535045466", title: "A December 26 note on X about an early debugger exit", observedAt: "2026-12-26" }
  - { url: "https://github.com/minitest/minitest/blob/v6.0.0/lib/minitest.rb#L69-L86", title: "Minitest 6.0.0 autorun and exit handling", observedAt: "2026-12-26" }
  - { url: "https://github.com/ruby/debug/pull/1230", title: "Koichi Sasada’s experiments with agents and Rake in ruby/debug", observedAt: "2026-12-26" }
  - { url: "https://github.com/ruby/rake/blob/v13.3.1/lib/rake/testtask.rb#L99-L122", title: "Rake 13.3.1 source for the test task", observedAt: "2026-12-26" }
  - { url: "https://www.reddit.com/r/ruby/comments/1uctjor/q_claude_code_able_to_run_capybara_tests_with/", title: "A Ruby developer’s report and replies about Claude Code and Capybara", observedAt: "2026-12-26" }
  - { url: "https://docs.ruby-lang.org/en/4.0/Integer.html#method-i-ceildiv", title: "Ruby 4.0 Integer documentation for ceildiv", observedAt: "2026-12-26" }
---

**No.** A Ruby script with a known bug returned exit code 0 in our debugger. Run normally, the same file returned 1. The debugger quit before the script could check its answer. Before accepting an AI coding agent’s fix, run the original test command without the debugger and check which assertions actually ran.

The [December 25 release of Ruby 4.1](https://www.ruby-lang.org/en/news/2026/12/25/ruby-4-1-0-released/) puts this question in front of anyone letting an agent work unattended. A shell tool can wait for a process to finish while the debugger waits for someone to type. Batch mode resolves that standoff. What happens when the debugger runs out of instructions matters just as much.

## The missing third page

Imagine a support ticket about a customer who can see 20 of their 21 orders. Each page holds ten. The last order is in the database, but the site offers only two page links. Give the agent this small reproduction in an empty directory. Save it as `pages.rb` with the method definition on line 1.

```ruby
def page_count(items, size)
  pages = items / size
  pages
end

if __FILE__ == $PROGRAM_NAME
  result = page_count(21, 10)
  puts "returned #{result}"
  abort "expected 3" unless result == 3
end
```

The standalone check at the bottom catches the bad division. Try these commands one at a time in a POSIX shell that stays open after a failed command. Read `$?` immediately after each run.

```sh
ruby pages.rb
echo $?
rdbg --batch --break 'pages.rb:3 pre: info locals' pages.rb
echo $?
rdbg --batch --break 'pages.rb:3 log: count={pages}' pages.rb
echo $?
```

We ran these commands on macOS with Ruby 4.0.2 and `debug` 1.13.3. The debugger gained these options in [debug 1.12.0](https://github.com/ruby/debug/releases/tag/v1.12.0), before the Ruby 4.1 release. Check `ruby -v`, `rdbg --version` and `rdbg --help` in the agent’s own shell. In a project managed by Bundler, use `bundle exec rdbg --help` to see what the project actually loads.

Our first run printed `returned 2` and exited 1. The second showed `pages = 2` in the local variables and exited **0**. It never printed a line beginning with `returned`. The third emitted `count=2`, printed `returned 2` and exited 1.

Why the reversal? At line 3, the calculation is complete but the method has yet to return. The middle command inspects the local variables and stops. With no more debugger commands to consume, batch mode quits the program. The check below the method never gets its turn. The [batch-mode guide](https://github.com/ruby/debug#batch-mode-especially-for-ai-agents) explains the exit behavior, a detail [one reader flagged on X](https://x.com/kamel_laimene/status/2136718846535045466) the day after Ruby 4.1 shipped.

Use `pre: info locals` when a snapshot answers your question. Use `log:` when you need to see the value **and** let the caller evaluate it. A logpoint inside a busy loop can flood an agent’s context. Here a single integer on the return path tells us everything we need.

## When the test fails but the trace is empty

In his [account of testing the debugger with coding agents](https://github.com/ruby/debug/pull/1230), Koichi Sasada describes an agent that attached to Rake while a child process ran the test. That is an easy mistake to make if the agent simply prepends `rdbg` to the command you normally use.

To see the difference, create a `test` directory alongside `pages.rb` and save this as `test/pages_test.rb`. You need the `minitest` and `rake` gems. We used Minitest 6.0.0 and Rake 13.3.1.

```ruby
require "minitest/autorun"
require_relative "../pages"

class PagesTest < Minitest::Test
  def test_partial_page
    assert_equal 3, page_count(21, 10)
    assert_equal 2, page_count(20, 10)
    assert_equal 0, page_count(0, 10)
  end
end
```

Save the following as `Rakefile` in the same directory as `pages.rb`.

```ruby
require "rake/testtask"
Rake::TestTask.new(:test) { |t| t.pattern = "test/*_test.rb" }
```

Run `rake test` once to confirm the first assertion fails. Then compare these two ways of tracing the same line.

```sh
rdbg --batch --break 'pages.rb:3 log: count={pages}' -c -- rake test
rdbg --batch --break 'pages.rb:3 log: count={pages}' test/pages_test.rb
```

Both runs failed with an expected value of 3 and an actual value of 2. Both initially labeled the breakpoint `(pending)`. Only the second printed `count=2`. The [Rake test task](https://github.com/ruby/rake/blob/v13.3.1/lib/rake/testtask.rb#L99-L122) launches Ruby to run the tests. In the first command the debugger watched the launcher. Running the test file directly put the debugger in the process that evaluated `page_count`.

An initial `(pending)` means the target has yet to load. Look for a later log line with an actual value. The startup message echoing `count={pages}` only proves that the debugger read the instruction.

There is another wrinkle. We repeated the stopping breakpoint with the Minitest file. It exited 1 with no completed test summary. [Minitest’s exit handlers](https://github.com/minitest/minitest/blob/v6.0.0/lib/minitest.rb#L69-L86) can affect the status. A rule that treats every early stop as a zero would miss this case.

## What if the agent cannot reproduce the failure?

A developer in [a Ruby community discussion about Claude Code and Capybara](https://www.reddit.com/r/ruby/comments/1uctjor/q_claude_code_able_to_run_capybara_tests_with/) could use ChromeDriver outside the agent but had trouble starting it inside the agent’s environment. Another developer reported success with Cuprite. When the original poster switched, some tests still needed features the replacement lacked.

That discussion predates this release. It illustrates a different reason for a missing log line. If the browser fails during setup, the request may never reach your Ruby method. Check the first error and the name of the failing test before you change either the driver or the application.

For a failure that appears only in the full suite, keep the original command, seed and test order. Running a single file saves time but can remove the shared state that triggers the bug. Remove preceding tests in small groups, rerunning each time. If the failure disappears, restore the last group and narrow it down further.

## Put the last order back

For a nonnegative item count and a positive page size, change just line 2 to `pages = items.ceildiv(size)`. Ruby’s [integer ceiling division](https://docs.ruby-lang.org/en/4.0/Integer.html#method-i-ceildiv) includes a partially filled page. Adding one to every quotient would fix 21 orders but give 20 orders a blank third page. The second assertion guards against that tempting patch. The third checks the empty list.

Run `ruby pages.rb`, `ruby test/pages_test.rb` and finally `rake test` without the debugger. Our script printed `returned 3`. Both test commands reported one test, three assertions, no failures, no errors and no skips. Before the fix, the first failed assertion had prevented the other two from running. The test file stayed byte-for-byte identical.

## What to ask the agent for

Ask for the failing command, one observed value from the target process, the diff and the final uninstrumented test summary. For this ticket, a useful handoff fits in three lines.

```text
Before     21 orders, page size 10, expected 3 and got 2
Change     pages.rb line 2 uses ceildiv, tests unchanged
After      rake test ran 1 test and 3 assertions, all passed
```

If you use [Taskman](/tool/taskman-53ae643d) to give each ticket its own Git worktree, compare `pwd` in the agent session and the terminal running the final check. If you use [Squeeze](/tool/squeeze-f1286a68) to shorten terminal output, keep the raw run until you have checked the logpoint and the assertion count. When reviewing the patch with [Twain](/tool/twain-acbdd2ad) on Linux or with `git diff`, look at the tests as closely as the implementation.

The result worth reporting to support is that order 21 now has a page, order 20 still fits on page two, and the empty list stays empty. Those are three claims a reviewer can check. A single exit code cannot tell you which of them the agent tested.
